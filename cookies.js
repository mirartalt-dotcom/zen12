(() => {
  'use strict';
  // A single preference for the page and the embedded calculator.
  try {
    if (window.parent !== window && window.parent.DzenPreferences) {
      window.DzenPreferences = window.parent.DzenPreferences;
      return;
    }
  } catch (_) {}
  const key = 'dzen_cookie_choice_v1';
  const optional = ['dzen.embedded.calc', 'dzen.embedded.micseen', 'dzen.embedded.variant', 'dzen.embedded.expiry'];
  const policy = new URL('./privacy/#cookies', document.currentScript.src);
  const read = () => {
    try {
      const choice = document.cookie.split('; ').find(s => s.startsWith(key + '='))?.split('=')[1];
      if (choice === 'allow' || choice === 'deny') return choice;
    } catch (_) {}
    return null;
  };
  let temporary = null;
  const value = () => temporary || read();
  const clearOptional = () => {
    for (const item of optional) {
      try { localStorage.removeItem(item); } catch (_) {}
    }
  };
  window.DzenPreferences = {
    allowed: () => value() === 'allow',
    get(item) {
      try { if (this.allowed()) return localStorage.getItem(item); } catch (_) {}
      return null;
    },
    set(item, content) {
      try { if (this.allowed()) localStorage.setItem(item, content); } catch (_) {}
    }
  };
  // Leave a visitor's pre-upgrade result untouched until they choose.
  let expired = false;
  try {
    const expiry = Number(localStorage.getItem('dzen.embedded.expiry'));
    expired = expiry > 0 && Date.now() >= expiry;
  } catch (_) {}
  if (value() === 'deny' || (!value() && expired)) clearOptional();
  function start() {
    const banner = document.createElement('section');
    banner.id = 'cookie-notice';
    banner.setAttribute('aria-labelledby', 'cookie-heading');
    banner.setAttribute('aria-describedby', 'cookie-info');
    banner.hidden = true;
    banner.innerHTML = `
      <div class="cookie-text">
        <div class="cookie-title"><h2 id="cookie-heading">Файлы cookie</h2><a href="${policy.href}">Подробнее</a></div>
        <p id="cookie-info">Сохранять ответы и результат калькулятора на этом устройстве?</p>
      </div>
      <div class="cookie-buttons">
        <button type="button" data-cookie="deny">Отклонить</button>
        <button type="button" data-cookie="allow">Принять</button>
      </div>`;
    document.body.append(banner);
    let opener;
    const settings = document.querySelector('[data-cookie-settings]');
    function open(event) {
      opener = event?.currentTarget;
      banner.hidden = false;
      const active = value();
      for (const btn of banner.querySelectorAll('button')) {
        btn.setAttribute('aria-pressed', String(btn.dataset.cookie === active));
      }
      if (opener) banner.querySelector('button').focus({preventScroll:true});
    }
    function close() {
      banner.hidden = true;
      opener?.focus({preventScroll:true});
      opener = null;
    }
    settings?.addEventListener('click', event => {
      event.preventDefault();
      open(event);
    });
    banner.addEventListener('keydown', e => {
      if (e.key === 'Escape' && opener && value()) close();
    });
    banner.querySelector('a').addEventListener('click', () => {
      if (location.pathname.replace(/\/$/,'') === policy.pathname.replace(/\/$/,'')) {
        close();
      }
    });
    function refresh() {
      if (!value() && location.hash !== '#cookies') open();
      else if (!opener) close();
    }
    for (const btn of banner.querySelectorAll('button')) {
      btn.addEventListener('click', () => {
        const choice = btn.dataset.cookie;
        try {
          document.cookie = key + '=' + choice + '; Max-Age=15552000; Path=/; SameSite=Lax' +
            (location.protocol === 'https:' ? '; Secure' : '');
        } catch (_) {}
        temporary = (read() === choice) ? null : choice;
        if (choice === 'deny') clearOptional();
        else window.DzenPreferences.set('dzen.embedded.expiry', String(Date.now() + 15552000000));
        close();
      });
    }
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && value() && !opener) close();
    });
    if (!value() && location.hash !== '#cookies') open();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start);
  else start();
})();
