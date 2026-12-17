package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"go/ast"
	"go/parser"
	"go/token"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"testing"
)

// copyApp copies testdata/app (a lock pinning acl/grant 0.2, keys/list 0.2 and
// vault/get 0.3) into a temporary directory.
func copyApp(t *testing.T) string {
	t.Helper()
	dst := t.TempDir()
	err := filepath.Walk("testdata/app", func(path string, info os.FileInfo, err error) error {
		if err != nil {
			return err
		}
		rel, _ := filepath.Rel("testdata/app", path)
		target := filepath.Join(dst, rel)
		if info.IsDir() {
			return os.MkdirAll(target, 0o755)
		}
		data, err := os.ReadFile(path)
		if err != nil {
			return err
		}
		return os.WriteFile(target, data, 0o644)
	})
	if err != nil {
		t.Fatal(err)
	}
	return dst
}

func readTree(t *testing.T, root string) map[string]string {
	t.Helper()
	out := map[string]string{}
	err := filepath.Walk(root, func(path string, info os.FileInfo, err error) error {
		if err != nil || info.IsDir() {
			return err
		}
		rel, _ := filepath.Rel(root, path)
		data, err := os.ReadFile(path)
		out[filepath.ToSlash(rel)] = string(data)
		return err
	})
	if err != nil {
		t.Fatal(err)
	}
	return out
}

func TestGeneratesTheLockedPackagesDeterministically(t *testing.T) {
	app := copyApp(t)
	lock := filepath.Join(app, "trust-tasks.lock")
	out := filepath.Join(app, "internal", "tasks")
	if err := run(options{Lock: lock, Out: out}); err != nil {
		t.Fatal(err)
	}
	first := readTree(t, out)
	for _, want := range []string{
		markerFile,
		"trusttasks.go",
		"acl/grant/v0_2/payload.go",
		"keys/list/v0_2/payload.go",
		"vault/get/v0_3/payload.go",
		// The sourced task, under a directory named for its source.
		"acme/payments/settle/v1_0/payload.go",
	} {
		if _, ok := first[want]; !ok {
			t.Errorf("%s was not generated", want)
		}
	}
	if len(first) != 6 {
		t.Errorf("generated %d files, want 6: %v", len(first), first)
	}
	settle := first["acme/payments/settle/v1_0/payload.go"]
	for _, want := range []string{
		"package acmepaymentssettlev1_0\n",
		// Identity is the bundle's typeUri, not rebuilt under trusttasks.org.
		`const TypeURI = "https://tasks.example.com/spec/payments/settle/1.0"`,
		`const ResponseTypeURI = "https://tasks.example.com/spec/payments/settle/1.0#response"`,
		"References *[]string       `json:\"references,omitempty\"`",
	} {
		if !strings.Contains(settle, want) {
			t.Errorf("acme/payments/settle/v1_0 lacks %q", want)
		}
	}
	if !strings.Contains(first["trusttasks.go"], "package tasks\n") {
		t.Errorf("root package not named for the out directory")
	}
	vault := first["vault/get/v0_3/payload.go"]
	for _, want := range []string{
		"package vaultgetv0_3\n",
		`"github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go/trusttasks"`,
		// Optional slices are pointers: present-and-empty is not absent.
		"RedactedFields *[]string  `json:\"redactedFields,omitempty\"`",
		`const ResponseTypeURI = "https://trusttasks.org/spec/vault/get/0.3#response"`,
	} {
		if !strings.Contains(vault, want) {
			t.Errorf("vault/get/v0_3 lacks %q", want)
		}
	}

	// A stale file in the owned directory goes; the output is byte-identical.
	stale := filepath.Join(out, "old", "v0_1", "payload.go")
	if err := os.MkdirAll(filepath.Dir(stale), 0o755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(stale, []byte("package old\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := run(options{Lock: lock, Out: out}); err != nil {
		t.Fatal(err)
	}
	second := readTree(t, out)
	if len(second) != len(first) {
		t.Fatalf("regeneration left %d files, want %d", len(second), len(first))
	}
	for k, v := range first {
		if second[k] != v {
			t.Errorf("%s differs between runs", k)
		}
	}
}

func TestRefusesADirectoryItDidNotWrite(t *testing.T) {
	app := copyApp(t)
	out := filepath.Join(app, "src")
	if err := os.MkdirAll(out, 0o755); err != nil {
		t.Fatal(err)
	}
	keep := filepath.Join(out, "main.go")
	if err := os.WriteFile(keep, []byte("package main\n"), 0o644); err != nil {
		t.Fatal(err)
	}
	err := run(options{Lock: filepath.Join(app, "trust-tasks.lock"), Out: out, Package: "src"})
	if err == nil || !strings.Contains(err.Error(), "no "+markerFile+" marker") {
		t.Fatalf("got %v, want a refusal naming the marker", err)
	}
	if _, err := os.Stat(keep); err != nil {
		t.Fatal("the refusal deleted a file")
	}
	if err := run(options{Lock: filepath.Join(app, "trust-tasks.lock"), Out: app}); err == nil {
		t.Fatal("generating over the lock's own directory was not refused")
	}
}

func TestRefusesATamperedBundle(t *testing.T) {
	app := copyApp(t)
	path := filepath.Join(app, "trust-tasks", "vault", "get", "0.3.bundle.json")
	data, _ := os.ReadFile(path)
	if err := os.WriteFile(path, bytes.Replace(data, []byte(`"draft"`), []byte(`"standard"`), 1), 0o644); err != nil {
		t.Fatal(err)
	}
	out := filepath.Join(app, "gen")
	err := run(options{Lock: filepath.Join(app, "trust-tasks.lock"), Out: out})
	if err == nil || !strings.Contains(err.Error(), "vendored bundle does not match trust-tasks.lock — run `trust-tasks check`") {
		t.Fatalf("got %v", err)
	}
	if _, err := os.Stat(out); err == nil {
		t.Fatal("a refused run wrote output")
	}
}

// rewriteBundle edits a vendored bundle and re-pins its digest in the lock, as
// if the registry had published it so.
func rewriteBundle(t *testing.T, app, slug, version string, edit func([]byte) []byte) {
	t.Helper()
	path := filepath.Join(app, "trust-tasks", filepath.FromSlash(slug), version+".bundle.json")
	old, _ := os.ReadFile(path)
	updated := edit(old)
	if bytes.Equal(old, updated) {
		t.Fatal("edit changed nothing")
	}
	if err := os.WriteFile(path, updated, 0o644); err != nil {
		t.Fatal(err)
	}
	digest := func(b []byte) string { s := sha256.Sum256(b); return "sha256:" + hex.EncodeToString(s[:]) }
	lockPath := filepath.Join(app, "trust-tasks.lock")
	lock, _ := os.ReadFile(lockPath)
	lock = bytes.Replace(lock, []byte(digest(old)), []byte(digest(updated)), 1)
	if err := os.WriteFile(lockPath, lock, 0o644); err != nil {
		t.Fatal(err)
	}
}

func TestRefusesAnUnknownBundleVersion(t *testing.T) {
	app := copyApp(t)
	rewriteBundle(t, app, "vault/get", "0.3", func(b []byte) []byte {
		return bytes.Replace(b, []byte(`"bundleVersion":1`), []byte(`"bundleVersion":2`), 1)
	})
	err := run(options{Lock: filepath.Join(app, "trust-tasks.lock"), Out: filepath.Join(app, "gen")})
	if err == nil || !strings.Contains(err.Error(), "bundleVersion 2") {
		t.Fatalf("got %v", err)
	}
}

func TestRefusesADeprecationThatIsNotALifecycleNote(t *testing.T) {
	for _, note := range []string{`retired\nfunc init() { panic(1) }`, `superseded by vault/get/0.4\r\nvar x = 1`, `use something else`} {
		app := copyApp(t)
		rewriteBundle(t, app, "vault/get", "0.3", func(b []byte) []byte {
			return bytes.Replace(b, []byte(`"deprecation":null`), []byte(`"deprecation":"`+note+`"`), 1)
		})
		err := run(options{Lock: filepath.Join(app, "trust-tasks.lock"), Out: filepath.Join(app, "gen")})
		if err == nil || !strings.Contains(err.Error(), "is not a lifecycle note") {
			t.Fatalf("%q: got %v", note, err)
		}
	}
	for _, note := range []string{"retired", "retired; use vault/get/0.4", "superseded by vault/get/0.4"} {
		if !lifecycleNote.MatchString(note) {
			t.Errorf("%q should be a lifecycle note", note)
		}
	}
}

func TestSkipsWithdrawnAndFrameworkVersions(t *testing.T) {
	app := copyApp(t)
	rewriteBundle(t, app, "vault/get", "0.3", func(b []byte) []byte {
		return bytes.Replace(b, []byte(`"status":"draft"`), []byte(`"status":"withdrawn"`), 1)
	})
	lockPath := filepath.Join(app, "trust-tasks.lock")
	lock, _ := os.ReadFile(lockPath)
	lock = append(lock, []byte("\n[[task]]\nslug = \"trust-task-ok\"\nversion = \"0.1\"\ntype_uri = \"https://trusttasks.org/spec/trust-task-ok/0.1\"\ndigest = \"sha256:"+strings.Repeat("0", 64)+"\"\n")...)
	if err := os.WriteFile(lockPath, lock, 0o644); err != nil {
		t.Fatal(err)
	}
	res, err := loadAndGenerate(options{Lock: lockPath, Out: filepath.Join(app, "gen")})
	if err != nil {
		t.Fatal(err)
	}
	for _, f := range res.files {
		if f.slug == "vault/get" || f.slug == "trust-task-ok" {
			t.Errorf("%s was generated", f.rel)
		}
	}
	notes := strings.Join(res.notes, "\n")
	if !strings.Contains(notes, "vault/get 0.3: skipped — withdrawn") || !strings.Contains(notes, "trust-task-ok 0.1: skipped — a framework specification") {
		t.Errorf("notes: %s", notes)
	}
}

func TestLockParser(t *testing.T) {
	good := "# Written by `trust-tasks`. Do not edit by hand.\nversion = 1\nregistry = \"https://trusttasks.org\"\n\n" +
		"[[task]]\nslug = \"vault/get\"\nversion = \"0.3\"\ntype_uri = \"https://trusttasks.org/spec/vault/get/0.3\"\ndigest = \"sha256:" + strings.Repeat("a", 64) + "\"\n"
	lock, err := parseLock(good)
	if err != nil {
		t.Fatal(err)
	}
	if len(lock.Tasks) != 1 || lock.Tasks[0].Slug != "vault/get" || lock.Registry != "https://trusttasks.org" {
		t.Fatalf("%+v", lock)
	}
	if lock, err := parseLock("version = 1\nregistry = \"x\"\n"); err != nil || len(lock.Tasks) != 0 {
		t.Fatalf("an empty lock: %v", err)
	}
	for name, bad := range map[string]string{
		"version 2":       strings.Replace(good, "version = 1", "version = 2", 1),
		"unknown member":  good + "extra = \"x\"\n",
		"unknown top":     strings.Replace(good, "registry =", "extra = \"x\"\nregistry =", 1),
		"other table":     good + "[meta]\n",
		"missing digest":  strings.Replace(good, "digest = \"sha256:"+strings.Repeat("a", 64)+"\"\n", "", 1),
		"bad version":     strings.Replace(good, "version = \"0.3\"", "version = \"0.3.1\"", 1),
		"bad slug":        strings.Replace(good, "slug = \"vault/get\"", "slug = \"_vault/get\"", 1),
		"bad digest":      strings.Replace(good, "sha256:", "md5:", 1),
		"duplicate":       good + good[strings.Index(good, "[[task]]"):],
		"unquoted string": strings.Replace(good, "slug = \"vault/get\"", "slug = vault/get", 1),
		"no registry":     strings.Replace(good, "registry = \"https://trusttasks.org\"\n", "", 1),
	} {
		if _, err := parseLock(bad); err == nil {
			t.Errorf("%s: accepted", name)
		}
	}
}

func TestIdentifiers(t *testing.T) {
	for in, want := range map[string]string{
		"sessionId":   "SessionID",
		"DIDDoc":      "DIDDoc",
		"identifier":  "Identifier",
		"1of2":        "N1of2",
		"":            "X",
		"vid-a_b":     "VIDAB",
		"sha256Hash":  "Sha256Hash",
		"allowedKeys": "AllowedKeys",
	} {
		if got := goIdent(in); got != want {
			t.Errorf("goIdent(%q) = %q, want %q", in, got, want)
		}
	}
	if got := goPackageName("did-management/resolve", "0.12"); got != "didmanagementresolvev0_12" {
		t.Errorf("goPackageName = %q", got)
	}
	if got := goString("a\"b\\c\n\x01é`"); got != "\"a\\\"b\\\\c\\n\\x01é`\"" {
		t.Errorf("goString = %s", got)
	}
}

// TestGeneratedPackagesCompile builds the generated tree — the three official
// packages and the sourced one — in a throwaway module against this checkout's
// runtime, as an application would.
func TestGeneratedPackagesCompile(t *testing.T) {
	if _, err := exec.LookPath("go"); err != nil {
		t.Skip("no go command on PATH")
	}
	app := copyApp(t)
	core, err := filepath.Abs("../..")
	if err != nil {
		t.Fatal(err)
	}
	mod := "module example.com/app\n\ngo 1.24\n\n" +
		"require github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go v0.0.0-00010101000000-000000000000\n\n" +
		"replace github.com/trustoverip/dtgwg-trust-tasks-tf/trust-tasks-go => " + filepath.ToSlash(core) + "\n"
	if err := os.WriteFile(filepath.Join(app, "go.mod"), []byte(mod), 0o644); err != nil {
		t.Fatal(err)
	}
	if err := run(options{Lock: filepath.Join(app, "trust-tasks.lock"), Out: filepath.Join(app, "tasks")}); err != nil {
		t.Fatal(err)
	}
	cmd := exec.Command("go", "vet", "./...")
	cmd.Dir = app
	cmd.Env = append(os.Environ(), "GOFLAGS=-mod=mod", "GOWORK=off")
	if out, err := cmd.CombinedOutput(); err != nil {
		t.Fatalf("go vet of the generated tree: %v\n%s", err, out)
	}
}

// withLock rewrites the app's lock through edit.
func withLock(t *testing.T, app string, edit func(string) string) string {
	t.Helper()
	path := filepath.Join(app, "trust-tasks.lock")
	data, _ := os.ReadFile(path)
	updated := edit(string(data))
	if updated == string(data) {
		t.Fatal("lock edit changed nothing")
	}
	if err := os.WriteFile(path, []byte(updated), 0o644); err != nil {
		t.Fatal(err)
	}
	return path
}

func TestSourceRefusals(t *testing.T) {
	expect := func(t *testing.T, lock, want string) {
		t.Helper()
		_, err := loadAndGenerate(options{Lock: lock, Out: filepath.Join(filepath.Dir(lock), "gen")})
		if err == nil || !strings.Contains(err.Error(), want) {
			t.Fatalf("got %v, want an error containing %q", err, want)
		}
	}

	t.Run("source named like an official slug's first segment", func(t *testing.T) {
		app := copyApp(t)
		lock := withLock(t, app, func(s string) string {
			s = strings.Replace(s, "[sources.acme]", "[sources.vault]", 1)
			return strings.Replace(s, `source = "acme"`, `source = "vault"`, 1)
		})
		expect(t, lock, "source `vault` has the same name as the first segment of the official task vault/get")
	})

	t.Run("framework slug from a source", func(t *testing.T) {
		app := copyApp(t)
		lock := withLock(t, app, func(s string) string {
			return strings.Replace(s, `source = "acme"
slug = "payments/settle"`, `source = "acme"
slug = "trust-task-ok"`, 1)
		})
		expect(t, lock, "trust-task-ok is a framework specification and cannot come from source `acme`")
	})

	t.Run("source with no table", func(t *testing.T) {
		app := copyApp(t)
		lock := withLock(t, app, func(s string) string {
			return strings.Replace(s, `source = "acme"`, `source = "other"`, 1)
		})
		expect(t, lock, "names source `other`, which has no [sources.other] table")
	})

	t.Run("source with both url and path", func(t *testing.T) {
		app := copyApp(t)
		lock := withLock(t, app, func(s string) string {
			return strings.Replace(s, `url = "https://tasks.example.com"`, `url = "https://tasks.example.com"
path = "../acme"`, 1)
		})
		expect(t, lock, "needs exactly one of `url` and `path`")
	})

	t.Run("sourced bundle under trusttasks.org", func(t *testing.T) {
		app := copyApp(t)
		rewriteBundle(t, app, "@acme/payments/settle", "1.0", func(b []byte) []byte {
			return bytes.Replace(b, []byte(`"typeUri":"https://tasks.example.com/`), []byte(`"typeUri":"https://trusttasks.org/`), 1)
		})
		lock := withLock(t, app, func(s string) string {
			return strings.Replace(s, `type_uri = "https://tasks.example.com/`, `type_uri = "https://trusttasks.org/`, 1)
		})
		expect(t, lock, "a task from source `acme` has the official Type URI")
	})

	t.Run("official bundle under another authority", func(t *testing.T) {
		app := copyApp(t)
		rewriteBundle(t, app, "vault/get", "0.3", func(b []byte) []byte {
			return bytes.Replace(b, []byte(`"typeUri":"https://trusttasks.org/`), []byte(`"typeUri":"https://tasks.example.com/`), 1)
		})
		lock := withLock(t, app, func(s string) string {
			return strings.Replace(s, `type_uri = "https://trusttasks.org/spec/vault/get/0.3"`, `type_uri = "https://tasks.example.com/spec/vault/get/0.3"`, 1)
		})
		expect(t, lock, "an official task's Type URI https://tasks.example.com/spec/vault/get/0.3 is not under https://trusttasks.org/")
	})
}

// typeOrder lists a generated package's top-level type names in file order.
func typeOrder(t *testing.T, path string) []string {
	t.Helper()
	src, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	var names []string
	for _, line := range strings.Split(string(src), "\n") {
		if rest, ok := strings.CutPrefix(line, "type "); ok {
			names = append(names, strings.Fields(rest)[0])
		}
	}
	return names
}

// The bundle's defsOrder decides the order `$defs` types are declared in; a
// bundle built before the member existed (testdata/app's are) falls back to
// the schema's key-sorted order.
func TestDefsOrder(t *testing.T) {
	gen := func(app string) []string {
		out := filepath.Join(app, "gen")
		if err := run(options{Lock: filepath.Join(app, "trust-tasks.lock"), Out: out}); err != nil {
			t.Fatal(err)
		}
		return typeOrder(t, filepath.Join(out, "vault", "get", "v0_3", "payload.go"))
	}
	withOrder := func(order string) string {
		app := copyApp(t)
		rewriteBundle(t, app, "vault/get", "0.3", func(b []byte) []byte {
			return bytes.Replace(b, []byte("{"), []byte(`{"defsOrder":{"/schema":`+order+`,"/responseSchema":[]},"defOrigins":{},`), 1)
		})
		return app
	}

	sorted := "AttachmentRef DigestMultibase Ext Response SecretKind SiteTarget VaultEntry Payload"
	if got := strings.Join(gen(copyApp(t)), " "); got != sorted {
		t.Errorf("without defsOrder: %s, want %s", got, sorted)
	}
	authored := "Response Ext VaultEntry AttachmentRef DigestMultibase SecretKind SiteTarget Payload"
	if got := strings.Join(gen(withOrder(`["Response","Ext","VaultEntry","AttachmentRef","DigestMultibase","SecretKind","SiteTarget"]`)), " "); got != authored {
		t.Errorf("with defsOrder: %s, want %s", got, authored)
	}

	for order, want := range map[string]string{
		`["Response","Ext"]`: "names 2 definitions, the schema has 7",
		`["Response","Ext","VaultEntry","AttachmentRef","DigestMultibase","SecretKind","Nope"]`:       `names "Nope"`,
		`["Response","Ext","VaultEntry","AttachmentRef","DigestMultibase","SecretKind","SecretKind"]`: `names "SecretKind"`,
	} {
		app := withOrder(order)
		err := run(options{Lock: filepath.Join(app, "trust-tasks.lock"), Out: filepath.Join(app, "gen")})
		if err == nil || !strings.Contains(err.Error(), want) {
			t.Errorf("defsOrder %s: got %v, want an error containing %q", order, err, want)
		}
	}
}

// TestReservedNames: a schema-derived name never redeclares an identifier the
// generated file declares itself — the tail's constants and policies, or an
// enum constant. scripts/test-checks/go-bindings-names.test.mjs holds the
// prebuilt generator to the same names.
func TestReservedNames(t *testing.T) {
	const obj = `{"type":"object","properties":{"x":{"type":"string"}}}`
	schema := `{"type":"object","properties":{` +
		`"schemaJson":` + obj + `},"$defs":{` +
		`"Spec":` + obj + `,` +
		`"TypeURI":{"type":"string"},` +
		`"Extends":{"type":"string","enum":["a"]},` +
		`"Deprecation":` + obj + `,` +
		`"PayloadSchemaJSON":{"type":"string"},` +
		`"ResponseSpec":{"type":"string"},` +
		`"ResponseTypeURI":{"type":"string"},` +
		`"ResponsePayloadSchemaJSON":{"type":"string"},` +
		`"Type":{"type":"string","enum":["URI"]},` +
		`"Kind":{"type":"string","enum":["spec"]},` +
		`"KindSpec":` + obj + `,` +
		`"Thing":` + obj + `,` +
		`"Response":{"type":"object","properties":{"spec":` + obj + `}}}}`
	b := &bundle{
		TypeURI:        "https://trusttasks.org/spec/probe/0.1",
		Slug:           "probe",
		Version:        "0.1",
		Schema:         []byte(schema),
		ResponseSchema: []byte(`{"type":"object"}`),
	}
	g, err := generatePackage(b, "", "sha256:00")
	if err != nil {
		t.Fatal(err)
	}
	file, err := parser.ParseFile(token.NewFileSet(), g.rel, g.code, 0)
	if err != nil {
		t.Fatal(err)
	}
	seen := map[string]int{}
	for _, decl := range file.Decls {
		gd, ok := decl.(*ast.GenDecl)
		if !ok {
			continue
		}
		for _, spec := range gd.Specs {
			switch s := spec.(type) {
			case *ast.TypeSpec:
				seen[s.Name.Name]++
			case *ast.ValueSpec:
				for _, n := range s.Names {
					seen[n.Name]++
				}
			}
		}
	}
	for name, n := range seen {
		if n > 1 {
			t.Errorf("%s is declared %d times:\n%s", name, n, g.code)
		}
	}
	for _, want := range append([]string{
		"Spec2", "TypeURI2", "Extends2", "Extends2A", "Deprecation2", "PayloadSchemaJSON2",
		"ResponseSpec2", "ResponseTypeURI2", "ResponsePayloadSchemaJSON2",
		"TypeURI_", "KindSpec_", "KindSpec", "ResponseSpec3", "PayloadSchemaJSON3",
		"Thing", "Response", "Payload",
	}, tailIdentifiers...) {
		if seen[want] != 1 {
			t.Errorf("%s is declared %d times, want once:\n%s", want, seen[want], g.code)
		}
	}
}

// TestRequiredNullableMembersKeepTheirKey: a required member whose schema
// admits null is a pointer, so nil can stand for null, and it has no
// omitempty, so that null is written. With omitempty a nil pointer drops the
// key and the document fails its own schema's `required`. An optional member
// keeps omitempty, and a required non-nullable one stays a plain value.
// specs/smoke/required_nullable_test.go holds the prebuilt generator to the
// same tags, on a real specification.
func TestRequiredNullableMembersKeepTheirKey(t *testing.T) {
	schema := `{"type":"object","required":["expiresAt","grant","name"],"properties":{` +
		`"expiresAt":{"type":["string","null"]},` +
		`"grant":{"type":["object","null"],"properties":{"x":{"type":"string"}}},` +
		`"name":{"type":"string"},` +
		`"label":{"type":["string","null"]}},"$defs":{"Response":{"type":"object"}}}`
	b := &bundle{
		TypeURI:        "https://trusttasks.org/spec/probe/0.1",
		Slug:           "probe",
		Version:        "0.1",
		Schema:         []byte(schema),
		ResponseSchema: []byte(`{"type":"object"}`),
	}
	g, err := generatePackage(b, "", "sha256:00")
	if err != nil {
		t.Fatal(err)
	}
	for _, want := range []*regexp.Regexp{
		regexp.MustCompile("\tExpiresAt +\\*string +`json:\"expiresAt\"`\n"),
		regexp.MustCompile("\tGrant +\\*PayloadGrant +`json:\"grant\"`\n"),
		regexp.MustCompile("\tName +string +`json:\"name\"`\n"),
		regexp.MustCompile("\tLabel +trusttasks\\.Nullable\\[string\\] +`json:\"label,omitzero\"`\n"),
	} {
		if !want.Match(g.code) {
			t.Errorf("no field matches %s:\n%s", want, g.code)
		}
	}
}

// TestMissingRequiredNullableMemberIsRefused: a struct with required members
// whose schema admits null gets an UnmarshalJSON that refuses a payload
// leaving one out, naming each such member and no other (issue #1377). A
// struct with none gets no method, and its package does not import errors.
// specs/smoke/required_nullable_test.go decodes with the prebuilt package.
func TestMissingRequiredNullableMemberIsRefused(t *testing.T) {
	schema := `{"type":"object","required":["expiresAt","grant","name"],"properties":{` +
		`"expiresAt":{"type":["string","null"]},` +
		`"grant":{"type":["object","null"],"properties":{"x":{"type":"string"}}},` +
		`"name":{"type":"string"},` +
		`"label":{"type":["string","null"]}},"$defs":{"Response":{"type":"object"}}}`
	b := &bundle{
		TypeURI:        "https://trusttasks.org/spec/probe/0.1",
		Slug:           "probe",
		Version:        "0.1",
		Schema:         []byte(schema),
		ResponseSchema: []byte(`{"type":"object"}`),
	}
	g, err := generatePackage(b, "", "sha256:00")
	if err != nil {
		t.Fatal(err)
	}
	code := string(g.code)
	for _, want := range []string{
		"func (v *Payload) UnmarshalJSON(data []byte) error {",
		`if _, ok := members["expiresAt"]; !ok {`,
		`if _, ok := members["grant"]; !ok {`,
		"\t\"errors\"\n",
	} {
		if !strings.Contains(code, want) {
			t.Errorf("generated code lacks %q:\n%s", want, code)
		}
	}
	for _, unwanted := range []string{`members["name"]`, `members["label"]`, "func (v *PayloadGrant) UnmarshalJSON"} {
		if strings.Contains(code, unwanted) {
			t.Errorf("generated code has %q:\n%s", unwanted, code)
		}
	}

	b.Schema = []byte(`{"type":"object","required":["name"],"properties":{"name":{"type":"string"}},"$defs":{"Response":{"type":"object"}}}`)
	g, err = generatePackage(b, "", "sha256:00")
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(g.code), "UnmarshalJSON") || strings.Contains(string(g.code), `"errors"`) {
		t.Errorf("a struct with no required nullable member got a refusal:\n%s", g.code)
	}
}

// TestOptionalNullableMembersAreNullable: an optional member whose schema
// admits null is a trusttasks.Nullable tagged omitzero, so absent, null and a
// value stay apart on the way in and out. A non-nullable optional member is
// still a pointer, and a nullable member the generator renders as
// json.RawMessage (it already keeps an explicit null) is left as it is.
// specs/smoke/optional_nullable_test.go round-trips the prebuilt packages.
func TestOptionalNullableMembersAreNullable(t *testing.T) {
	schema := `{"type":"object","required":["id"],"properties":{` +
		`"id":{"type":"string"},` +
		`"label":{"type":["string","null"]},` +
		`"count":{"type":["integer","null"]},` +
		`"keys":{"type":["array","null"],"items":{"type":"string"}},` +
		`"step":{"type":["object","null"],"properties":{"x":{"type":"string"}}},` +
		`"reason":{"type":"string"},` +
		`"any":{"oneOf":[{"type":"string"},{"type":"null"}]}},"$defs":{"Response":{"type":"object"}}}`
	b := &bundle{
		TypeURI:        "https://trusttasks.org/spec/probe/0.1",
		Slug:           "probe",
		Version:        "0.1",
		Schema:         []byte(schema),
		ResponseSchema: []byte(`{"type":"object"}`),
	}
	g, err := generatePackage(b, "", "sha256:00")
	if err != nil {
		t.Fatal(err)
	}
	for _, want := range []*regexp.Regexp{
		regexp.MustCompile("\tID +string +`json:\"id\"`\n"),
		regexp.MustCompile("\tLabel +trusttasks\\.Nullable\\[string\\] +`json:\"label,omitzero\"`\n"),
		regexp.MustCompile("\tCount +trusttasks\\.Nullable\\[int64\\] +`json:\"count,omitzero\"`\n"),
		regexp.MustCompile("\tKeys +trusttasks\\.Nullable\\[\\[\\]string\\] +`json:\"keys,omitzero\"`\n"),
		regexp.MustCompile("\tStep +trusttasks\\.Nullable\\[PayloadStep\\] +`json:\"step,omitzero\"`\n"),
		regexp.MustCompile("\tReason +\\*string +`json:\"reason,omitempty\"`\n"),
		regexp.MustCompile("\tAny +json\\.RawMessage +`json:\"any,omitempty\"`\n"),
	} {
		if !want.Match(g.code) {
			t.Errorf("no field matches %s:\n%s", want, g.code)
		}
	}
}
