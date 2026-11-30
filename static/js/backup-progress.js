(function (bucketpilotUI, once, settings) {
  'use strict';
  bucketpilotUI.behaviors.bucketpilotFileActivity = {
    attach(context) {
      once('bucketpilot-file-activity', '[data-file-activity]', context).forEach((section) => {
        const find = (selector) => section.querySelector(selector);
        const form = find('[data-file-filters]');
        const search = find('#bp-file-search');
        const status = find('#bp-file-status');
        const size = find('#bp-file-size');
        const clear = find('[data-clear-file-filters]');
        const previous = find('[data-file-previous]');
        const next = find('[data-file-next]');
        const pager = previous.parentElement;
        const results = find('[data-file-results]');
        const error = find('[data-file-error]');
        let page = Number(section.dataset.page);
        let timer;
        let controller;
        let refreshPending = false;
        let renderedHtml;

        function pageAddress(params, pageNumber) {
          const address = new URL(form.action);
          address.search = params;
          address.searchParams.set('page', pageNumber);
          return address;
        }

        async function load(targetPage, quiet = false) {
          window.clearTimeout(timer);
          timer = undefined;
          controller?.abort();
          const request = new AbortController();
          controller = request;
          refreshPending = false;
          const params = new URLSearchParams(new FormData(form));
          params.set('page', targetPage);
          const endpoint = new URL(section.dataset.filesUrl, window.location.origin);
          endpoint.search = params;
          error.hidden = true;
          results.setAttribute('aria-busy', 'true');
          try {
            const response = await fetch(endpoint, {signal: request.signal, cache: 'no-store'});
            const data = await response.json();
            if (!response.ok || typeof data.html !== 'string') { throw new Error(); }
            if (controller !== request) { return; }
            const pageChanged = page !== data.page;
            page = data.page;
            if (renderedHtml !== data.html) {
              find('[data-file-rows]').innerHTML = data.html;
              renderedHtml = data.html;
            }
            if (!quiet || pageChanged) { results.scrollTop = 0; }
            find('[data-file-count]').textContent =
              `${bucketpilotUI.formatPlural(data.total, '@count result', '@count results')} · ${bucketpilotUI.t('Page')} ${page + 1} / ${data.pages}`;
            previous.hidden = page === 0;
            next.hidden = page + 1 >= data.pages;
            pager.hidden = data.pages === 1;
            previous.href = pageAddress(params, Math.max(0, page - 1));
            next.href = pageAddress(params, page + 1);
            clear.href = form.action + '?' + new URLSearchParams({size: params.get('size')});
            if (!quiet || pageChanged) { bucketpilotUI.replaceAddress(pageAddress(params, page)); }
          } catch (issue) {
            if (!quiet && controller === request && issue.name !== 'AbortError') {
              error.textContent = bucketpilotUI.t('File activity could not be loaded. Try refreshing.');
              error.hidden = false;
            }
          } finally {
            if (controller === request) {
              controller = undefined;
              results.removeAttribute('aria-busy');
              if (refreshPending && !timer) { load(page, true); }
            }
          }
        }

        form.addEventListener('submit', (event) => { event.preventDefault(); load(0); });
        search.addEventListener('input', () => {
          controller?.abort();
          window.clearTimeout(timer);
          timer = window.setTimeout(() => load(0), 450);
        });
        for (const control of [status, size]) { control.addEventListener('change', () => load(0)); }
        clear.addEventListener('click', (event) => {
          event.preventDefault();
          search.value = status.value = '';
          load(0);
        });
        find('[data-file-refresh]').addEventListener('click', () => load(page));
        previous.addEventListener('click', (event) => { event.preventDefault(); load(Math.max(0, page - 1)); });
        next.addEventListener('click', (event) => { event.preventDefault(); load(page + 1); });
        section.addEventListener('bucketpilot:refresh-file-activity', () => {
          if (controller || timer) { refreshPending = true; }
          else { load(page, true); }
        });
      });
    },
  };

  bucketpilotUI.behaviors.bucketpilotBackupProgress = {
    attach: function (context) {
      once('bucketpilot-progress', '#bucketpilot-backup-progress', context).forEach(function (element) {
        let timer;
        let failures = 0;
        let polling = false; let finished = false;
        const poll = async function () {
          if (polling || finished) { return; }
          window.clearTimeout(timer);
          if (!element.isConnected || document.hidden) {
            timer = window.setTimeout(poll, 2000);
            return;
          }
          polling = true;
          try {
            const response = await fetch(settings.bucketpilotBackupProgress, {credentials: 'same-origin', cache: 'no-store'});
            if (!response.ok) { throw new Error('Progress unavailable'); }
            const data = await response.json();
            const tone = bucketpilotUI.bucketpilotDisplay.tone(data.status);
            if (element.dataset.bpTone !== tone) { element.dataset.bpTone = tone; }
            const root = element.closest('[data-backup-detail]') || element;
            const text = (selector, value) => { const target = root.querySelector(selector); if (target && target.textContent !== String(value)) { target.textContent = value; } };
            text('[data-progress-summary]', data.headline || data.summary);
            text('[data-progress-technical-summary]', data.summary);
            text('[data-detail-status]', data.status_label || bucketpilotUI.bucketpilotDisplay.status(data.status));
            const badge = root.querySelector('[data-detail-status]');
            if (badge) { badge.dataset.bpTone = tone; badge.dataset.bpStatus = data.status; }
            root.querySelectorAll('[data-progress-value]').forEach((target) => {
              const value = new Intl.NumberFormat(document.documentElement.lang || undefined).format(Number(data[target.dataset.progressValue]));
              if (target.textContent !== value) { target.textContent = value; }
              if (target.dataset.progressValue === 'failed') { target.classList.toggle('has-failures', Number(data.failed) > 0); }
            });
            text('[data-progress-scan]', bucketpilotUI.formatPlural(Number(data.scan_errors), '1 discovery issue', '@count discovery issues'));
            const scan = root.querySelector('[data-progress-scan]'); if (scan) { scan.hidden = Number(data.scan_errors) === 0; }
            text('[data-progress-bytes]', bucketpilotUI.bucketpilotDisplay.bytes(data.processed_bytes));
            root.querySelectorAll('[data-progress-date]').forEach((target) => {
              const stamp = Number(data[target.dataset.progressDate]);
              const value = stamp > 0 ? new Intl.DateTimeFormat(document.documentElement.lang || undefined, {timeZone: settings.bucketpilotBackupTimezone || 'UTC', dateStyle: 'medium', timeStyle: 'short', hour12: true}).format(new Date(stamp * 1000)) : '—';
              if (target.textContent !== value) { target.textContent = value; }
            });
            text('[data-progress-notice]', data.notice || '');
            const notice = root.querySelector('[data-progress-notice]'); if (notice) { notice.hidden = !data.notice; }
            text('[data-progress-error]', data.error || '');
            const issue = root.querySelector('[data-progress-error]'); if (issue) { issue.hidden = !data.error; }
            const active = ['pending', 'queued', 'scanning', 'running'].includes(data.status);
            root.querySelectorAll('[data-backup-action]').forEach((control) => { control.hidden = control.dataset.backupAction === 'cancel' ? !active : !['failed', 'cancelled'].includes(data.status); });
            const bar = element.querySelector('progress');
            if (data.total_files > 0 && data.status !== 'scanning') {
              const value = Math.min(100, data.processed_files / data.total_files * 100);
              if (!bar.hasAttribute('value') || bar.value !== value) { bar.value = value; }
            }
            else if (bar.hasAttribute('value')) { bar.removeAttribute('value'); }
            bar.hidden = !active && Number(data.total_files) === 0;
            text('[data-progress-feedback]', '');
            failures = 0;
            if (!['pending', 'queued', 'scanning', 'running'].includes(data.status)) { finished = true; return; }
          }
          catch (error) {
            failures += 1;
            element.querySelector('[data-progress-feedback]').textContent = failures >= 5 ? bucketpilotUI.t('Live updates paused. Reload this page to retry; background processing continues independently.') : bucketpilotUI.t('Progress temporarily unavailable. Retrying…');
            if (failures >= 5) { return; }
          }
          finally { polling = false; }
          timer = window.setTimeout(poll, 2000);
        };
        timer = window.setTimeout(poll, 2000);
        window.addEventListener('focus', poll);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) { poll(); } });
        window.addEventListener('pageshow', (event) => { if (event.persisted) { poll(); } });
        window.addEventListener('pagehide', function () { window.clearTimeout(timer); }, {once: true});
      });
    }
  };
})(window.bucketpilotUI, window.bucketpilotOnce, window.bucketpilotSettings);
