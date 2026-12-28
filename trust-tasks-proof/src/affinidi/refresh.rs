//! How often one DID is resolved again past the cache.
//!
//! Anyone can send a document naming a verification method that does not
//! exist, so each DID gets one new resolution an interval, and only a fixed
//! number of them run at the same time.

use std::collections::HashMap;
use std::future::Future;
use std::sync::{Arc, Mutex, PoisonError};
use std::time::Duration;

use tokio::sync::Semaphore;
use tokio::time::Instant;

/// How many DIDs are remembered. Beyond them, the one resolved again longest
/// ago is forgotten, so naming many DIDs does not keep a new one out.
const MAX_DIDS: usize = 1024;

/// How many of these resolutions run at the same time. One over the number is
/// not started and does not count for its DID; proofs that need no new
/// resolution are unaffected.
const MAX_RUNNING: usize = 256;

/// When a DID was last resolved again, and whether that gave a document.
/// Locked while it runs, so the others asking about the DID wait for it.
type Last = Arc<tokio::sync::Mutex<Option<(Instant, bool)>>>;

/// One resolution past the cache for a DID in each interval.
pub(super) struct RefreshLimit {
    interval: Duration,
    max_dids: usize,
    dids: Mutex<HashMap<String, Last>>,
    running: Arc<Semaphore>,
}

impl RefreshLimit {
    pub(super) fn new(interval: Duration) -> Self {
        Self::with_bounds(interval, MAX_DIDS, MAX_RUNNING)
    }

    fn with_bounds(interval: Duration, max_dids: usize, max_running: usize) -> Self {
        Self {
            interval,
            max_dids,
            dids: Mutex::default(),
            running: Arc::new(Semaphore::new(max_running)),
        }
    }

    /// Run `refresh` for `did` unless it ran within the interval. Whether the
    /// last one, now or then, gave a document: it is in the cache, and a
    /// caller that read the cache before may find another there.
    ///
    /// It runs in a task of its own and ends whatever becomes of the caller:
    /// a sender that hangs up must not use up the DID's interval for nothing.
    /// So `refresh` must have a deadline. One that fails counts too, and
    /// cannot be repeated at will.
    pub(super) async fn run<F>(&self, did: &str, refresh: F) -> bool
    where
        F: Future<Output = bool> + Send + 'static,
    {
        let Some(last) = self.last(did) else {
            return false;
        };
        let mut last = last.lock_owned().await;
        if let Some((_, found)) = last.filter(|(at, _)| at.elapsed() < self.interval) {
            return found;
        }
        // Not waited for: a queue behind slow hosts would delay everybody.
        let Ok(running) = self.running.clone().try_acquire_owned() else {
            return false;
        };
        *last = Some((Instant::now(), false));
        // The task holds the lock, so those waiting get its result.
        let task = tokio::spawn(async move {
            let found = refresh.await;
            *last = Some((Instant::now(), found));
            drop(running);
            found
        });
        task.await.unwrap_or(false)
    }

    /// The record of `did`, in place of the oldest one where there is no room.
    /// `None` when every record is in use.
    fn last(&self, did: &str) -> Option<Last> {
        let mut dids = self.dids.lock().unwrap_or_else(PoisonError::into_inner);
        if let Some(last) = dids.get(did) {
            return Some(last.clone());
        }
        if dids.len() >= self.max_dids {
            // One in use is held by its user as well as by the map, and new
            // users come only through the map.
            let oldest = dids
                .iter()
                .filter(|(_, last)| Arc::strong_count(last) == 1)
                .filter_map(|(did, last)| Some((last.try_lock().ok()?.map(|(at, _)| at), did)))
                .min()
                .map(|(_, did)| did.clone())?;
            dids.remove(&oldest);
        }
        Some(dids.entry(did.to_string()).or_default().clone())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::atomic::{AtomicUsize, Ordering};

    const INTERVAL: Duration = Duration::from_secs(30);
    const A: &str = "did:web:a.example";
    const B: &str = "did:web:b.example";
    const C: &str = "did:web:c.example";

    /// A refresh that takes `secs`, gives `found` and counts itself in `runs`.
    fn refresh(
        runs: &Arc<AtomicUsize>,
        secs: u64,
        found: bool,
    ) -> impl Future<Output = bool> + Send + 'static {
        let runs = runs.clone();
        async move {
            runs.fetch_add(1, Ordering::SeqCst);
            tokio::time::sleep(Duration::from_secs(secs)).await;
            found
        }
    }

    #[tokio::test(start_paused = true)]
    async fn a_did_has_one_refresh_an_interval_whether_or_not_it_succeeds() {
        for found in [true, false] {
            let limit = RefreshLimit::new(INTERVAL);
            let runs = Arc::default();
            for _ in 0..5 {
                assert_eq!(limit.run(A, refresh(&runs, 0, found)).await, found);
            }
            assert_eq!(runs.load(Ordering::SeqCst), 1);
            assert_eq!(limit.run(B, refresh(&runs, 0, found)).await, found);
            assert_eq!(runs.load(Ordering::SeqCst), 2, "each DID has its own");
            tokio::time::advance(INTERVAL).await;
            limit.run(A, refresh(&runs, 0, found)).await;
            assert_eq!(runs.load(Ordering::SeqCst), 3);
        }
    }

    #[tokio::test(start_paused = true)]
    async fn a_refresh_ends_although_its_caller_is_gone() {
        let limit = RefreshLimit::new(INTERVAL);
        let runs = Arc::default();
        let caller = limit.run(A, refresh(&runs, 5, true));
        assert!(tokio::time::timeout(Duration::from_secs(1), caller)
            .await
            .is_err());
        // The next caller waits for that one, and gets its result.
        assert!(limit.run(A, refresh(&runs, 5, false)).await);
        assert_eq!(runs.load(Ordering::SeqCst), 1);
    }

    #[tokio::test(start_paused = true)]
    async fn a_refresh_that_panics_counts_as_failed() {
        let limit = RefreshLimit::new(INTERVAL);
        assert!(!limit.run(A, async { panic!("on purpose") }).await);
        assert!(!limit.run(A, async { true }).await);
        assert_eq!(limit.running.available_permits(), MAX_RUNNING);
    }

    #[tokio::test(start_paused = true)]
    async fn the_oldest_did_gives_way_but_never_one_in_use() {
        let limit = Arc::new(RefreshLimit::with_bounds(INTERVAL, 2, 9));
        let runs = Arc::default();
        // A is the oldest, and still running.
        let slow = tokio::spawn({
            let (limit, a) = (limit.clone(), refresh(&runs, 5, true));
            async move { limit.run(A, a).await }
        });
        tokio::time::sleep(Duration::from_secs(1)).await;
        assert!(limit.run(B, refresh(&runs, 0, true)).await);
        assert!(limit.run(C, refresh(&runs, 0, true)).await, "instead of B");
        assert!(slow.await.unwrap());
        assert!(limit.run(A, refresh(&runs, 0, false)).await, "remembered");
        assert_eq!(runs.load(Ordering::SeqCst), 3);
        // C ended before A.
        assert!(limit.run(B, refresh(&runs, 0, true)).await);
        assert_eq!(limit.dids.lock().unwrap().len(), 2);
        assert!(!limit.dids.lock().unwrap().contains_key(C));

        // With all in use there is no room.
        tokio::time::advance(INTERVAL).await;
        let (a, b, c) = tokio::join!(
            limit.run(A, refresh(&runs, 5, true)),
            limit.run(B, refresh(&runs, 5, true)),
            limit.run(C, refresh(&runs, 5, true)),
        );
        assert_eq!((a, b, c), (true, true, false));
    }

    #[tokio::test(start_paused = true)]
    async fn a_refresh_over_the_number_running_is_not_started() {
        let limit = RefreshLimit::with_bounds(INTERVAL, 9, 1);
        let runs = Arc::default();
        let (a, b) = tokio::join!(
            limit.run(A, refresh(&runs, 5, true)),
            limit.run(B, refresh(&runs, 5, true)),
        );
        assert_eq!((a, b), (true, false));
        assert_eq!(runs.load(Ordering::SeqCst), 1);
        // It did not count for the DID.
        assert!(limit.run(B, refresh(&runs, 5, true)).await);
    }
}
