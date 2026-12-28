//! How often one DID is resolved again past the cache.
//!
//! Anyone can send a document naming a verification method that does not
//! exist, so each DID gets one new resolution an interval, and the resolver a
//! fixed number of them in all.

use std::collections::HashMap;
use std::future::Future;
use std::sync::{Arc, Mutex, PoisonError};
use std::time::Duration;

use tokio::time::Instant;

/// How many DIDs may be resolved again within one interval. A DID over it is
/// not, until another's interval has passed; proofs that need no new
/// resolution are unaffected.
const MAX_DIDS: usize = 1024;

/// When a DID was last resolved again, and whether that gave a document.
/// Locked while it runs, so the others asking about the DID wait for it.
type Last = Arc<tokio::sync::Mutex<Option<(Instant, bool)>>>;

/// One resolution past the cache for a DID in each interval.
pub(super) struct RefreshLimit {
    interval: Duration,
    max_dids: usize,
    dids: Mutex<HashMap<String, Last>>,
}

impl RefreshLimit {
    pub(super) fn new(interval: Duration) -> Self {
        Self {
            interval,
            max_dids: MAX_DIDS,
            dids: Mutex::default(),
        }
    }

    /// Run `refresh` for `did` unless it ran within the interval. Whether the
    /// last one, now or then, gave a document: it is in the cache, and a
    /// caller that read the cache before may find another there.
    ///
    /// One that fails or is cancelled counts too, so it cannot be repeated at
    /// will.
    pub(super) async fn run<F>(&self, did: &str, refresh: F) -> bool
    where
        F: Future<Output = bool>,
    {
        let Some(last) = self.last(did) else {
            return false;
        };
        let mut last = last.lock().await;
        if let Some((_, found)) = last.filter(|(at, _)| at.elapsed() < self.interval) {
            return found;
        }
        *last = Some((Instant::now(), false));
        let found = refresh.await;
        *last = Some((Instant::now(), found));
        found
    }

    /// The record of `did`, or `None` where there is no room for one.
    fn last(&self, did: &str) -> Option<Last> {
        let mut dids = self.dids.lock().unwrap_or_else(PoisonError::into_inner);
        if let Some(last) = dids.get(did) {
            return Some(last.clone());
        }
        if dids.len() >= self.max_dids {
            // One in use is held by its user as well as by the map.
            dids.retain(|_, last| {
                Arc::strong_count(last) > 1
                    || last.try_lock().map_or(true, |last| {
                        last.is_some_and(|(at, _)| at.elapsed() < self.interval)
                    })
            });
            if dids.len() >= self.max_dids {
                return None;
            }
        }
        Some(dids.entry(did.to_string()).or_default().clone())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicUsize, Ordering};

    const INTERVAL: Duration = Duration::from_secs(30);

    #[tokio::test(start_paused = true)]
    async fn a_did_has_one_refresh_an_interval_whether_or_not_it_succeeds() {
        for found in [true, false] {
            let limit = RefreshLimit::new(INTERVAL);
            let runs = AtomicUsize::new(0);
            let refresh = || async {
                runs.fetch_add(1, Ordering::SeqCst);
                found
            };
            for _ in 0..5 {
                assert_eq!(limit.run("did:web:a.example", refresh()).await, found);
            }
            assert_eq!(runs.load(Ordering::SeqCst), 1);
            assert_eq!(limit.run("did:web:b.example", refresh()).await, found);
            assert_eq!(runs.load(Ordering::SeqCst), 2, "each DID has its own");
            tokio::time::advance(INTERVAL).await;
            limit.run("did:web:a.example", refresh()).await;
            assert_eq!(runs.load(Ordering::SeqCst), 3);
        }
    }

    #[tokio::test(start_paused = true)]
    async fn a_cancelled_refresh_counts() {
        let limit = RefreshLimit::new(INTERVAL);
        let never = limit.run("did:web:a.example", std::future::pending());
        assert!(tokio::time::timeout(Duration::from_secs(1), never)
            .await
            .is_err());
        assert!(!limit.run("did:web:a.example", async { true }).await);
    }

    #[tokio::test(start_paused = true)]
    async fn the_number_of_dids_is_bounded() {
        let limit = RefreshLimit {
            max_dids: 2,
            ..RefreshLimit::new(INTERVAL)
        };
        assert!(limit.run("did:web:a.example", async { true }).await);
        assert!(limit.run("did:web:b.example", async { true }).await);
        assert!(!limit.run("did:web:c.example", async { true }).await);
        tokio::time::advance(INTERVAL).await;
        assert!(limit.run("did:web:c.example", async { true }).await);
        assert_eq!(limit.dids.lock().unwrap().len(), 1, "those past are gone");
    }
}
