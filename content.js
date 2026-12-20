// Developed by HuyTran1002
// @ts-nocheck
const isYtDomain = (typeof window !== 'undefined' && window.location && window.location.hostname) ?
  (window.location.hostname.includes('youtube.com') || window.location.hostname.includes('youtu.be')) : false;

const isYtSubFrame = (function() {
  try {
    if (typeof window === 'undefined' || window.self === window.top) return false;
    if (isYtDomain) return true;
    const ref = (typeof document !== 'undefined' && document.referrer) ? document.referrer.toLowerCase() : '';
    if (ref.includes('youtube.com') || ref.includes('youtu.be') || ref.includes('googlevideo.com')) return true;
    if (window.location && window.location.ancestorOrigins && window.location.ancestorOrigins.length > 0) {
      for (let i = 0; i < window.location.ancestorOrigins.length; i++) {
        const orig = String(window.location.ancestorOrigins[i] || '').toLowerCase();
        if (orig.includes('youtube.com') || orig.includes('youtu.be') || orig.includes('googlevideo.com')) return true;
      }
    }
  } catch (e) {}
  return false;
})();

if (!isYtDomain && !isYtSubFrame) {
  console.log('[Anti Pop-Under] Content Script (Isolated World) loaded successfully! (Developed by HuyTran1002)');
}

(function() {
  'use strict';

  if (isYtSubFrame || (isYtDomain && window.location.pathname && window.location.pathname.startsWith('/live_chat'))) {
    return;
  }


// Skip sensitive authentication, identity provider, developer portal, and extension store domains
let currentEnabledState = true;
try {
  if (typeof sessionStorage !== 'undefined') {
    if (sessionStorage.getItem('__webshield_enabled__') === 'false') {
      currentEnabledState = false;
    }
    const rawDisabled = sessionStorage.getItem('__webshield_disabled_domains__');
    if (rawDisabled) {
      const parsed = JSON.parse(rawDisabled);
      const host = window.location.hostname.toLowerCase();
      let refHost = '';
      try {
        if (window.self !== window.top && document.referrer) {
          refHost = new URL(document.referrer).hostname.toLowerCase();
        }
      } catch (e) {}
      if (Array.isArray(parsed) && parsed.some(domain =>
        host === domain || host.endsWith('.' + domain) || domain.endsWith('.' + host) ||
        (refHost && (refHost === domain || refHost.endsWith('.' + domain) || domain.endsWith('.' + refHost)))
      )) {
        currentEnabledState = false;
      }
    }
    if (document.documentElement && !currentEnabledState) {
      document.documentElement.setAttribute('data-anti-popunder-enabled', 'false');
    }
  }
} catch (e) {}

const SENSITIVE_DOMAINS = [
  'accounts.firefox.com', 'addons.mozilla.org', 'mozilla.org',
  'accounts.google.com', 'myaccount.google.com', 'chromewebstore.google.com', 'chrome.google.com',
  'mail.google.com', 'drive.google.com', 'drive.usercontent.google.com', 'usercontent.google.com', 'docs.google.com', 'calendar.google.com', 'meet.google.com', 'chat.google.com',
  'blogger.com', 'www.blogger.com', 'blogspot.com',
  'login.microsoftonline.com', 'login.live.com', 'appleid.apple.com',
  'microsoft.com', 'microsoftonline.com', 'cloud.microsoft', 'live.com', 'office.com', 'outlook.com', 'office365.com',
  'msftauth.net', 'msauth.net',
  'github.com', 'gitlab.com', 'id.atlassian.com', 'auth0.com',
  'paypal.com', 'stripe.com',
  'canva.com', 'figma.com', 'notion.so', 'trello.com'
];

const whitelistedDomains = [
  'accounts.firefox.com', 'addons.mozilla.org', 'mozilla.org',
  'google.com', 'google.com.vn', 'accounts.google.com', 'myaccount.google.com',
  'blogger.com', 'blogspot.com',
  'chromewebstore.google.com', 'chrome.google.com',
  'facebook.com', 'fb.com', 'm.facebook.com',
  'twitter.com', 'x.com',
  'github.com', 'gitlab.com', 'apple.com', 'appleid.apple.com',
  'microsoft.com', 'microsoftonline.com', 'cloud.microsoft', 'login.microsoftonline.com', 'login.live.com',
  'office.com', 'outlook.com', 'office365.com', 'live.com', 'msftauth.net', 'msauth.net',
  'paypal.com', 'stripe.com', 'momo.vn', 'vnpay.vn', 'onepay.vn', 'payoo.vn', 'shopeepay.vn', 'zalopay.vn',
  'youtube.com', 'youtu.be', 'zalo.me', 't.me', 'telegram.org',
  'linkedin.com', 'instagram.com', 'vimeo.com', 'dailymotion.com', 'twitch.tv',
  'auth0.com', 'firebaseapp.com', 'okta.com', 'id.atlassian.com',
  'canva.com', 'figma.com', 'notion.so'
];

let customWhitelistedDomains = [];
var isTargetPickerActive = false;
var pickerOverlay = null;
var pickerBadge = null;

function isCurrentPageWhitelisted() {
  try {
    const host = (window.location && window.location.hostname) ? window.location.hostname.toLowerCase() : '';
    let refHost = '';
    try {
      if (window.self !== window.top && document.referrer) {
        refHost = new URL(document.referrer).hostname.toLowerCase();
      }
    } catch (e) {}

    const isHardcoded = whitelistedDomains.some(domain => typeof domain === 'string' && (
      host === domain || host.endsWith('.' + domain) ||
      (refHost && (refHost === domain || refHost.endsWith('.' + domain)))
    ));
    const isCustom = (customWhitelistedDomains || []).some(domain => typeof domain === 'string' && (
      host === domain || host.endsWith('.' + domain) || domain.endsWith('.' + host) ||
      (refHost && (refHost === domain || refHost.endsWith('.' + domain) || domain.endsWith('.' + refHost)))
    ));
    return isHardcoded || isCustom || !currentEnabledState;
  } catch (e) {
    return false;
  }
}

const currentHost = (window.location && window.location.hostname) ? window.location.hostname.toLowerCase() : '';
if (SENSITIVE_DOMAINS.some(d => typeof d === 'string' && (currentHost === d || currentHost.endsWith('.' + d)))) {
  currentEnabledState = false;
  try {
    if (document.documentElement) {
      document.documentElement.setAttribute('data-anti-popunder-enabled', 'false');
    }
  } catch (e) {}
  // Completely inactive on sensitive/productivity domains
  return;
}

// Safe ID accessor that avoids DOM clobbering (e.g. form elements with <input name="id">) & SVGAnimatedString
function getSafeId(el) {
  if (!el || el.nodeType !== 1) return '';
  if (typeof el.id === 'string') return el.id;
  try {
    if (typeof el.getAttribute === 'function') {
      const attr = el.getAttribute('id');
      if (typeof attr === 'string') return attr;
    }
  } catch (e) {}
  return '';
}

// Whitelisted Firefox video rotate/zoom userscript UI elements
const USERSCRIPT_WHITELIST_SEL = 'player-util-bar, #player-util-bar, .player-util-bar, player-util-note, #player-util-note, .player-util-note, #ff-coccoc-video-style';
function isWhitelistedUserscriptUi(el) {
  if (!el || el.nodeType !== 1) return false;
  const tag = (el.tagName || '').toLowerCase();
  if (tag === 'player-util-bar' || tag === 'player-util-note') return true;
  const id = getSafeId(el);
  if (id === 'player-util-bar' || id === 'player-util-note' || id === 'ff-coccoc-video-style') return true;
  try {
    if (typeof el.closest === 'function' && el.closest(USERSCRIPT_WHITELIST_SEL)) return true;
  } catch (e) {}
  return false;
}

// Protect internal extension UI (target picker, badge, toasts, style tags)
function isExtensionElement(el) {
  if (!el || el.nodeType !== 1) return false;
  const id = getSafeId(el);
  if (id && (id.startsWith('adblock-max') || id.startsWith('webshield'))) return true;
  if (typeof el.hasAttribute === 'function' && el.hasAttribute('data-ws-internal')) return true;
  if (isWhitelistedUserscriptUi(el)) return true;
  return false;
}

// Fallback Main World Injector for Mobile Browsers (Kiwi, Lemur, Firefox Android)
// Ensures inject.js runs in the page's Main World even if browser ignores 'world: "MAIN"' in manifest.json
function ensureMainWorldLoaded() {
  try {
    if (!chrome || !chrome.runtime || !chrome.runtime.id) return;
    if (!window.location || (window.location.protocol !== 'http:' && window.location.protocol !== 'https:')) return;
    const host = currentHost || (window.location.hostname ? window.location.hostname.toLowerCase() : '');
    const isYt = isYtDomain || isYtSubFrame || host.includes('youtube.com') || host.includes('youtu.be') || host.includes('googlevideo.com');
    // YouTube strictly forbids chrome-extension:// script tags via CSP. inject.js is ALREADY running via manifest.json (world: "MAIN").
    if (isYt || !host || isCurrentPageWhitelisted() || SENSITIVE_DOMAINS.some(d => typeof d === 'string' && (host === d || host.endsWith('.' + d)))) return;
    if (document.documentElement && document.documentElement.getAttribute('data-webshield-main') === '1') {
      return; // Already injected and running in MAIN world!
    }
    const root = document.head || document.documentElement;
    if (!root) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', ensureMainWorldLoaded, { once: true });
      }
      return;
    }
    let scriptUrl = '';
    try {
      scriptUrl = chrome.runtime.getURL('inject.js');
    } catch (e) {
      return;
    }
    if (!scriptUrl || scriptUrl.includes('invalid')) return;
    const s = document.createElement('script');
    s.src = scriptUrl;
    s.async = false;
    try {
      root.appendChild(s);
    } catch (e) {
      try { s.remove(); } catch (err) {}
      return;
    }
    s.onload = () => { try { s.remove(); } catch (e) { } };
    s.onerror = () => { try { s.remove(); } catch (e) { } };
  } catch (e) { }
}
ensureMainWorldLoaded();
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', ensureMainWorldLoaded, { once: true });
}

// Check whether this extension context is still alive
function isContextValid() {
  try {
    return !!(chrome && chrome.runtime && chrome.runtime.id);
  } catch (e) {
    return false;
  }
}

// Safe wrapper to prevent 'Extension context invalidated' errors
function safeSendMessage(msg) {
  if (!isContextValid()) return;
  try {
    chrome.runtime.sendMessage(msg, () => {
      // Check and clear lastError to prevent 'Unchecked runtime.lastError' warnings
      const err = chrome.runtime.lastError;
    });
  } catch (e) {
    // Silently ignore invalidated context errors
  }
}


// Rate-limiting / deduplication cache for ad blocking reports to prevent storage storms
// Map<key, timestamp> with 5-minute TTL so re-visits are counted after enough time
const recentReportedUrls = new Map();
const REPORT_TTL_MS = 5 * 60 * 1000;
function reportAdBlocked(url, reason, count) {
  // Only skip if extension is entirely disabled — never skip due to cosmetic whitelist.
  // isCurrentPageWhitelisted() guards CSS injection only; ad block reports must always be forwarded.
  if (!currentEnabledState) return;
  const isYt = window.location.hostname.includes('youtube.com') || window.location.hostname.includes('youtu.be');
  if (!isYt) {
    const key = `${url || ''}|${reason || ''}`;
    const now = Date.now();
    const lastSeen = recentReportedUrls.get(key);
    if (lastSeen && (now - lastSeen) < REPORT_TTL_MS) return;
    recentReportedUrls.set(key, now);
  }
  // Prune stale entries to keep Map bounded
  if (recentReportedUrls.size > 100) {
    for (const [k, ts] of recentReportedUrls) {
      if (now - ts > REPORT_TTL_MS) recentReportedUrls.delete(k);
      if (recentReportedUrls.size <= 80) break;
    }
  }
  safeSendMessage({
    type: 'AD_BLOCKED',
    url: url || 'quảng cáo ẩn',
    reason: reason || 'Chặn phần tử quảng cáo',
    count: typeof count === 'number' && count > 0 ? count : 1
  });
}


// Detect embedded video player iframes across tube and streaming sites
const isEmbeddedPlayerFrame = (function () {
  if (window.self === window.top) return false;
  try {
    const host = (window.location && window.location.hostname) ? window.location.hostname.toLowerCase() : '';
    const path = (window.location && window.location.pathname) ? window.location.pathname.toLowerCase() : '';
    if (/streamvl|vlstream|streamc|embed\d*\.|play\d*\.|player|hls|stream|media|cdn|video|vidsrc|2embed|superembed|emturbovid|turbovid|turboviplay|turtleviplay|stbturbo|fc2stream|japopav|streamtape|strtape|strcloud|shavetape|voe\.sx|supremejav|dood|filemoon|streamwish|luluvid|vidhide|javggvideo/.test(host)) return true;
    if (/\/watch|\/embed|\/player|\/play|\/stream|\/hls|\/video|\/v\/|\/t\/|\/e\/|\/d\//.test(path)) return true;
    if (document.querySelector && document.querySelector('video, #video_player, .jwplayer, .video-js, .artplayer, .dplayer, .plyr')) return true;
  } catch (e) {}
  return false;
})();


const adSelectors = [
  // General explicit ad classes and IDs
  '.adsbox', '.ad-banner', '.sponsored-post', '.sponsored-ad',
  '.ad-slot', '.ads-slot', '.ad-holder', '.ads-holder',
  
  // Specific iframe ad networks
  'iframe[src*="adserver"]', 'iframe[src*="doubleclick"]', 'iframe[src*="adsterra"]',
  'iframe[src*="exoclick"]', 'iframe[src*="popads"]', 'iframe[src*="popcash"]',
  'iframe[src*="onclick"]', 'iframe[src*="greatcpmgate"]', 'iframe[src*="highcpmgate"]',
  
  // Specific ad container matchers
  'div[class*="banner-ad"]', 'div[class*="sponsored-post"]', 'div[class*="sponsored-ad"]',
  'div[class*="ad-placement"]', 'div[class*="ad-slot"]', 'div[class*="ads-slot"]',
  
  // Vietnamese specific ad classes (quangcao)
  '.quangcao', '.quang-cao',
  'div[class*="quangcao"]', 'div[class*="quang-cao"]', 'div[id*="quangcao"]',
  'div[id*="quang-cao"]',
  
  // Floating, catfish, and sticky ads
  '#adFloat', '#ad_float', '#ad-float', '.adFloat', '.ad-float',
  '#floatAd', '#float_ad', '#float-ad', '.floatAd', '.float-ad',
  '[id*="adFloat" i]', '[class*="adFloat" i]', '[id*="floatAd" i]', '[class*="floatAd" i]',
  '[id*="float_ad" i]', '[class*="float_ad" i]', '[id*="ad_float" i]', '[class*="ad_float" i]',
  '.catfish-ad', '[class*="catfish-ad"]', '[id*="catfish-ad"]',
  '.floating-ad', '[class*="floating-ad"]', '[id*="floating-ad"]',
  '.float-banner', '[class*="float-banner"]', '[id*="float-banner"]',
  '.sticky-ad', '[class*="sticky-ad"]', '[id*="sticky-ad"]',
  '#floating_left', '#floating_right', '.floating-left-ad', '.floating-right-ad',
  '#floating-left-ad', '#floating-right-ad', '#box-ad-banner', '#ad_center_banner',
  
  // Specific betting and gambling ad classes/IDs
  '[class*="w88"]', '[class*="fun88"]', '[class*="fb88"]', '[class*="m88"]',
  '[class*="kubet"]', '[class*="shbet"]', '[class*="789bet"]', '[class*="jun88"]',
  
  // Widgets
  '.mgid-widget', '.taboola-ad', '.outbrain-ad', '.criteo-ad',

  // Adult ad network tags (ExoClick, Monetag, PropellerAds) & anti-adblock overlays
  'ins[data-zoneid]', 'ins[class*="eas"]',
  'iframe[src*="smartpop"]', 'iframe[src*="mnaspm"]', 'iframe[src*="mayzaent"]',
  'iframe[src*="magsrv"]', 'iframe[src*="prplad"]', '#adbd',

  // VnSexTop1 & Adspro network banners
  '#popBannerAds', '#topBannerContainer', '#bottomBannerContainer', '#underPlayerAdsContainer',
  '.under-player-banner', '.top-banner-wrapper', '.bottom-banner-wrapper', '.top-banner-item',
  '.bottom-banner-item', '.pop-banner-close-btn', '.top-banner-close-btn', '.bottom-banner-close-btn',
  'img[src*="adspro.name"]',

  // VLXX & Adxcontent network banners, catfishes and hidden clickjack links
  '#vl-top-adx', '#vl-native-adx', '[id*="vl-"][id*="-adx"]',
  '.banner-preload-container', '[class*="banner-preload"]',
  '.catfish-top-container', '.catfish-bottom-container', '[class*="catfish-top"]', '[class*="catfish-bottom"]',
  'a[id^="bb"][style*="opacity:0"]', 'a[id^="bb"][style*="1px"]', 'a[id^="bb"][target="_blank"]',

  // XNhau and video banner networks
  '#catfishPcGuest', '.fxMidGrid', '.fxMidWrap', 'video.fxMid',
  '.video-ad-wrap', '.sponsor .video-ad-wrap', '.ad-container .video-ad-wrap',
  'video[src*="/static/media/pc-"]', 'source[src*="/static/media/pc-"]',

  // Xemcliphot & Cliphotnew floating gambling banners
  '.telegram2', '.telegram2-close', '#telegram2', 'div.telegram2',
  'a[href*="bboocclink015"]', 'a[href*="linkroyal.workers.dev"]', 'a[href*="shortlink.linkroyal"]',

  // Motphim & MusicSkins network ads, catfishes, popups and topfish banners
  '.no-ads-under', '[class*="no-ads-under"]', '.ads-banner', '[class*="ads-banner"]',
  'button[aria-label*="hide ads" i]', 'button[aria-label*="hide all ads" i]',
  'button[aria-label*="topfish" i]', 'button[aria-label*="catfish" i]',
  'a[href*="adqc.net"]', 'a[href*="6789x"]', 'a[href*="cm8806"]',
  'a[href*="gem88"]', 'a[href*="rikvip"]', 'a[href*="net88"]', 'a[href*="uk88"]',
  'a[href*="musicskins"]', 'a[href*="bom88"]', 'a[href*="vsbet"]',

  // Mflix.store & streaming site popup overlays and catfish ads
  '.preload_popup', '.preload_ads', '.close-preload-ads',
  '.cashfish-ads', '.close-cashfish-ads', 'a.btn-popup-click',

  // Tramphim headers and floating ad banners
  'aside[aria-label*="Quảng cáo" i]',
  '[aria-label*="Quảng cáo đầu trang" i]',
  '[aria-label*="Quảng cáo cuối trang" i]',
  'a[aria-label*="Quảng cáo SHBET" i]',
  'a[aria-label*="Quảng cáo F8BET" i]',
  'a[aria-label*="Quảng cáo SC88" i]',

  // Popup banners, overlays and catfish ads (qmhsexzd, phimmoi, stream sites)
  '.popup-grid', '.popup-banner',
  '#popup-container', '#popup-overlay', '.ad-banner',
  '#catfish-banner', '.catfish-banner',
  '.popup-ads', '.ads-popup', '.popup-quangcao', '.quangcao-popup',
  '.banner-popup', '.popup_banner', '.banner_popup',
  // TokyoMotion & Tube In-Player Ad Overlays
  '#nuevoa', '#anuevo', '#aclose', '.nva-center', '.nva-midroll',
  '.vast_clickthrough_layer', '.midroll_back', '.fluid_vpaid_slot',
  // DPlayer & Video Pre-roll Ad Overlays (51cg1, tube players)
  '.dplayer-pre-bg', '.dplayer-pre-countdown', '.dplayer-pre-img',
  '[class*="dplayer-pre-"]', '.dplayer-pre-playing .dplayer-pre-bg',
  '.dplayer-pre-playing .dplayer-pre-countdown', '.dplayer-pre-playing .dplayer-pre-img',
  // Javmost, Adsterra Social Bar & ExoClick Splash Overlays
  '[id^="atContainer-"]', '[id*="atContainer-"]', '[class*="atContainer-"]',
  '[id*="at-container"]', '[class*="at-container"]',
  '.adsbyexoclick', 'ins.adsbyexoclick', 'ins[data-zoneid]',
  'iframe[src*="splash.php"]', 'iframe[src*="syndication.exosrv"]',
  'iframe[src*="realsrv."]', 'iframe[src*="adxadserv."]',
  'iframe[src*="onclickmax."]', 'iframe[src*="eyebrowscrambledlater."]',
  'iframe[src*="pemsrv"]', 'iframe[src*="exdynsrv"]', 'iframe[src*="mnaspm"]', 'iframe[src*="mayzaent"]',
  '#SCSpotScript', '#custom_html-29',
  '#cboxOverlay', '#colorbox:has(iframe)',
  // KVS, Flowplayer & Tube in-player ad iframes & fallback panes
  '.fxPane', '#fxStartPane', '.fxPaneClose', '.fxPaneBody', '.fxFallback',
  'iframe[src*="html.php"]', 'iframe[src*="start_html"]', 'iframe[src*="pause_html"]',
  '.kt-player iframe[src*="html.php"]', '.player-holder iframe[src*="html.php"]',
  'div:has(> iframe[src*="html.php"])', 'div:has(> .fxPane)',
  '[data-cl-spot]', '[data-cl-overlay]', '[data-clocid]',
  // JWPlayer, VideoJS, ArtPlayer & HTML5 In-Player Ad Overlays
  '.jw-ad-container', '.jw-ad-controls', '.jw-flag-ads',
  '.vjs-ima3-html5', '.vjs-ads-label',
  '.dplayer-ads', '.art-ad',
  '#pop', '#pop1', '#pop2', '.div_pop', '.movv-ad', '[class*="bn-container"]'
];

function injectAdBlockCSS() {
  // Prevent duplicate insertion
  if (document.getElementById('anti-popunder-adblock-css')) return;
  
  // Do not inject generic ad blocking CSS on YouTube or whitelisted pages
  if (window.location.hostname.includes('youtube.com') || isCurrentPageWhitelisted()) return;

  // In embedded player iframes (e.g. dooplayer.com, sexkbj.top / vidhide), inject only targeted in-player ad overlay killer CSS
  if (isEmbeddedPlayerFrame) {
    const playerStyle = document.createElement('style');
    playerStyle.id = 'anti-popunder-adblock-css';
    playerStyle.textContent = `
      div[data-cl-overlay], [data-cl-spot], [data-clocid],
      .vast_clickthrough_layer, .fxPane, #fxStartPane, .fxFallback,
      ins.adsbyexoclick, ins[data-zoneid], [id^="atContainer-"],
      #adbd, .overdiv:not([class*="player"] *):not(video),
      div.video_ad, div.video_ad_fadein, #over_player_msg,
      #pop, #pop1, #pop2, .div_pop, .movv-ad, [class*="bn-container"],
      div[style*="z-index: 300000"], div[style*="z-index:300000"],
      body > div[style*="z-index: 2147483647"][style*="opacity: 0.01"],
      body > div[style*="z-index:2147483647"][style*="opacity:0.01"],
      body > div[style*="z-index: 2147483647"][style*="opacity: 0;"],
      body > div[style*="z-index:2147483647"][style*="opacity:0;"],
      div[style*="z-index: 2147483647"][style*="opacity: 0.01"],
      div[style*="z-index:2147483647"][style*="opacity:0.01"] {
        display: none !important;
        visibility: hidden !important;
        pointer-events: none !important;
        width: 0 !important;
        height: 0 !important;
        opacity: 0 !important;
        z-index: -999999 !important;
      }
      html.devtools-on .plyr, html.devtools-on #player, html.devtools-on .play-btn {
        display: block !important;
        visibility: visible !important;
        pointer-events: auto !important;
      }
    `;
    (document.head || document.documentElement).appendChild(playerStyle);
    return;
  }
  
  const style = document.createElement('style');
  style.id = 'anti-popunder-adblock-css';
  style.textContent = `${adSelectors.join(',\n')} {
    display: none !important;
    height: 0 !important;
    min-height: 0 !important;
    max-height: 0 !important;
    visibility: hidden !important;
    pointer-events: none !important;
    opacity: 0 !important;
  }
  
  /* Javmost Video Player & Play Button Guardian */
  #show_player {
    position: relative !important;
    pointer-events: auto !important;
    cursor: pointer !important;
  }
  #show_player center {
    pointer-events: auto !important;
  }
  #show_player button {
    position: absolute !important;
    top: 50% !important;
    left: 50% !important;
    transform: translate(-50%, -50%) !important;
    z-index: 2147483647 !important;
    pointer-events: auto !important;
    cursor: pointer !important;
    border: none !important;
    background: none !important;
  }
  #show_player .play-btn {
    position: absolute !important;
    top: 50% !important;
    left: 50% !important;
    transform: translate(-50%, -50%) !important;
    z-index: 2147483647 !important;
    pointer-events: auto !important;
    cursor: pointer !important;
  }
  #show_player iframe {
    position: relative !important;
    z-index: 10 !important;
    pointer-events: auto !important;
  }
  .thumbnail-container:has(> video.videoThumbnails[src=""]) picture img,
  .thumbnail-container:has(> video.videoThumbnails:not([src])) picture img {
    display: block !important;
  }
  .thumbnail-container > video.videoThumbnails[src=""],
  .thumbnail-container > video.videoThumbnails:not([src]) {
    display: none !important;
  }
  div[data-admpid],
  div[id^="ad_"],
  .exo-native-widget,
  .video-slider,
  body > div[style*="z-index: 2147483647"],
  body > div[style*="z-index: 999999"] {
    display: none !important;
    pointer-events: none !important;
    visibility: hidden !important;
  }

  /* === PRE-BLOCK: Hide ad elements by domain BEFORE they render (zero flash) === */
  
  /* Ad network iframes - block at CSS level before JS can scan */
  iframe[src*="doubleclick"], iframe[src*="googlesyndication"], iframe[src*="googleadservices"],
  iframe[src*="adsterra"], iframe[src*="exoclick"], iframe[src*="popads"], iframe[src*="popcash"],
  iframe[src*="propellerads"], iframe[src*="juicyads"], iframe[src*="jads.co"],
  iframe[src*="9splt.com"], iframe[src*="playhubconnect"], iframe[src*="cm8806.com"],
  iframe[src*="monetag"], iframe[src*="hilltopads"], iframe[src*="galaksion"],
  iframe[src*="clickadu"], iframe[src*="admaven"], iframe[src*="richads"],
  iframe[src*="onclickads"], iframe[src*="clktag"], iframe[src*="adserver"],
  iframe[src*="popunder"], iframe[src*="adtrue"], iframe[src*="adflex"],
  iframe[src*="eclick.vn"], iframe[src*="novanet.vn"], iframe[src*="mgid"],
  iframe[src*="taboola"], iframe[src*="outbrain"], iframe[src*="yuelongyy"],
  iframe[src*="linkroyal"], iframe[src*="abroadad"],
  iframe[src*="getjuicy"], iframe[src*="magsrv"],
  iframe[src*="mnaspm"], iframe[src*="mayzaent"], iframe[src*="prplad"], iframe[src*="smartpop"],
  iframe[src*="adformat"], iframe[src*="trafficjunky"],
  iframe[src*="tsyndicate"], iframe[src*="adxadserv"], iframe[src*="a-ads.com"],
  iframe[src*="adxcontent"],
  ins[data-zoneid], ins[class*="eas"], #adbd, .overdiv:not([class*="player"] *):not(video),
  .spot, div.spot, [data-clocid], div[data-cl-overlay],
  div[style*="position: fixed"][style*="bottom: 0"]:not([class*="player"]):not([class*="header"]):not([class*="nav"]):not(.top-links):not([id*="player"]),
  div[style*="position: fixed"][style*="bottom:0"]:not([class*="player"]):not([class*="header"]):not([class*="nav"]):not(.top-links):not([id*="player"]),
  div[style*="position:fixed"][style*="bottom:0"]:not([class*="player"]):not([class*="header"]):not([class*="nav"]):not(.top-links):not([id*="player"]),
  div[style*="bottom: 0px"][style*="position: fixed"]:not([class*="player"]):not([class*="header"]):not([class*="nav"]):not(.top-links):not([id*="player"]),
  div[style*="bottom: 0"][style*="position: fixed"]:not([class*="player"]):not([class*="header"]):not([class*="nav"]):not(.top-links):not([id*="player"]),
  div:has(> a[href*="acquirecarded"]), div:has(> a[href*="badlandlisp"]), div:has(> a[href*="sc88"]),
  a[href*="acquirecardedsullen.com"], a[href*="badlandlispyippee.com"],
  #vl-top-adx, #vl-native-adx, .banner-preload-container,
  .catfish-top-container, .catfish-bottom-container,
  a[id^="bb"][style*="opacity:0"], a[id^="bb"][style*="1px"],
  #catfishPcGuest, .fxMidGrid, .fxMidWrap, video.fxMid,
  .video-ad-wrap, .sponsor .video-ad-wrap, .ad-container .video-ad-wrap,
  #popBannerAds, #topBannerContainer, #bottomBannerContainer, #underPlayerAdsContainer,
  .under-player-banner, .top-banner-wrapper, .bottom-banner-wrapper,
  .video-ad-overlay, .jw-ad-ui, .vjs-ad-loading, .art-ad-container, .ads-overlay-wrapper,
  .dplayer-pre-bg, .dplayer-pre-countdown, .dplayer-pre-img, [class*="dplayer-pre-"] {
    display: none !important;
    visibility: hidden !important;
    pointer-events: none !important;
    width: 0 !important;
    height: 0 !important;
    opacity: 0 !important;
    z-index: -999999 !important;
  }

  /* Ad network images - only target explicit ad networks, NEVER generic banner/ad strings */
  img[src*="playhubconnect"], img[src*="juicyads"], img[src*="jads.co"],
  img[src*="adsterra"], img[src*="exoclick"], img[src*="//adserver."], img[src*=".adserver."],
  img[src*="abroadad.cache.wpscdn"], img[src*="streamvl.top/file/"][src*=".gif"],
  img[src*="cm8806.com"], img[src*="9splt.com"], img[src*="yuelongyy"],
  img[src*="adspro.name"], img[src*="cpmgate"], img[src*="monetag"],
  img[src*="propellerads"], img[src*="adtrue"] {
    display: none !important;
    visibility: hidden !important;
    width: 0 !important;
    height: 0 !important;
  }

  /* Ad network video elements - prevent pre-roll/overlay flash */
  video[src*="playhubconnect"], video[src*="adserver"], video[src*="popunder"],
  video[src*="juicyads"], video[src*="9splt.com"], video[src*="cm8806.com"],
  video[src*="vast"], video[src*="vpaid"], video[src*="/ads/"], video[src*="preroll"],
  video[src*="midroll"], video[src*="postroll"], video[src*="streamux.top"],
  video[src*="/static/media/pc-"] {
    display: none !important;
    visibility: hidden !important;
    width: 0 !important;
    height: 0 !important;
  }

  /* Ad network anchor links - prevent clickable ad areas from showing */
  a[href*="juicyads"], a[href*="jads.co"], a[href*="getjuicy"],
  a[href*="exoclick"], a[href*="adsterra"], a[href*="popads"],
  a[href*="popcash"], a[href*="propellerads"], a[href*="onclickads"],
  a[href*="adserver"], a[href*="doubleclick"], a[href*="cpmgate"],
  a[href*="profitablecpm"], a[href*="clktag"], a[href*="monetag"] {
    display: none !important;
    visibility: hidden !important;
    width: 0 !important;
    height: 0 !important;
  }

  /* === SEMANTIC PROCEDURAL FILTERS (:has) FOR SPONSORED FEEDS & NATIVE ADS === */
  article:has(span[aria-label*="Được tài trợ" i]),
  article:has(span[aria-label*="Sponsored" i]),
  article:has(span[aria-label*="Promoted" i]),
  div[data-pagelet*="FeedUnit"]:has(span[aria-label*="Được tài trợ" i]),
  div[data-pagelet*="FeedUnit"]:has(span[aria-label*="Sponsored" i]),
  div[data-testid="cellInnerDiv"]:has(svg + span:is([aria-label*="Sponsored" i], [aria-label*="Ad" i])),
  shreddit-post:has(shreddit-comment-badge[badge-type="sponsored"]),
  a[href*="/quang-cao/"],
  a[href*="/ad-click/"],
  [class*="sponsor-label"],
  a[href*="bit.ly/"][rel*="sponsored"],
  a[href*="shbet"],
  a[href*="f8bet"],
  a[href*="789bet"],
  a.no-ads-under,
  button[aria-label*="hide ads" i],
  button[aria-label*="hide all ads" i],
  button[aria-label*="topfish" i],
  button[aria-label*="catfish" i],
  a[href*="adqc"],
  a[href*="6789x"],
  a[href*="gem88"],
  a[href*="net88"],
  a[href*="uk88"],
  a[href*="rikvip"],
  a[href*="rikvipchinhhang"],
  a[href*="bom88"],
  a[href*="cm88"],
  a[href*="vsbet"],
  a[href*="musicskins"],
  a[href*="78win"],
  /* Block adcenter.cx iframes & links */
  iframe[src*="adcenter.cx"],
  img[src*="adcenter.cx"],
  a[href*="adcenter.cx"],
  /* TokyoMotion & Tube In-Player Ad Overlays & Popup Containers */
  #nuevoa, #anuevo, #aclose, .nva-center, .nva-midroll,
  .vast_clickthrough_layer, .midroll_back, .fluid_vpaid_slot,
  #popup-container, .ad-banner {
    display: none !important;
    visibility: hidden !important;
    height: 0 !important;
    pointer-events: none !important;
  }

  /* Off-screen bait stubs styling for anti-adblock detection stubs (100% CSP safe, zero inline styles) */
  #_preload-ads-1, #_preload-ads-2, #ads-banner, #google-ads, #adsbox, #ad-banner,
  .Adv.ad-center-header.adsbox,
  #catfishPcGuest, .fxMidGrid, .fxMidWrap, [id*="catfishPcGuest"], [class*="fxMidGrid"], [class*="fxMidWrap"] {
    position: fixed !important;
    top: -9999px !important;
    left: -9999px !important;
    width: 300px !important;
    height: 250px !important;
    opacity: 0.01 !important;
    pointer-events: none !important;
    overflow: hidden !important;
    z-index: -1 !important;
  }

  /* === END PRE-BLOCK === */

  /* Đảm bảo html & body luôn nhận tương tác chuột bình thường */
  html, body {
    pointer-events: auto !important;
  }

  /* Phục hồi điều khiển và trình phát video bị che chắn */
  .kt-player.is-ad-visible .fp-ui,
  .kt-player .fp-ui,
  .kt-player .fp-play,
  .kt-player video {
    display: block !important;
    pointer-events: auto !important;
    visibility: visible !important;
    opacity: 1 !important;
  }

  /* Ẩn lưới ô phủ tàng hình (micro-tile clickjacking) trên mobile — tuyệt đối chỉ khớp div rỗng không có ảnh nền */
  div[style*="position:fixed"][style*="opacity:0.01"]:empty:not([style*="background-image"]):not([style*="url("]),
  div[style*="position: fixed"][style*="opacity: 0.01"]:empty:not([style*="background-image"]):not([style*="url("]),
  div[style*="position:fixed"][style*="opacity: 0.01"]:empty:not([style*="background-image"]):not([style*="url("]),
  div[style*="position: fixed"][style*="opacity:0.01"]:empty:not([style*="background-image"]):not([style*="url("]),
  img[src*="javhdhello.com"],
  img[src*="/h5/files/overlay/"],
  iframe[src*="javhdhello.com"],
  iframe[src*="/h5/files/overlay/"],
  a:has(> img[src*="javhdhello.com"]),
  a:has(> img[src*="/h5/files/overlay/"]) {
    display: none !important;
    visibility: hidden !important;
    pointer-events: none !important;
    width: 0 !important;
    height: 0 !important;
  }
`;
  if (/(?:^|\.)avple\./i.test(window.location.hostname || '')) {
    style.textContent += `
  div[class*="_playerOverlay"] {
    display: none !important;
    visibility: hidden !important;
    pointer-events: none !important;
    opacity: 0 !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
    z-index: -999999 !important;
  }
  .plyr, .plyr video, .plyr__controls {
    filter: none !important;
    -webkit-filter: none !important;
    pointer-events: auto !important;
  }
`;
  }
  (document.head || document.documentElement).appendChild(style);
}

let ytStyleElement = null;

function injectYouTubeAdBlockCSS() {
  // Never inject on the live chat iframe itself
  if (window.location.pathname.startsWith('/live_chat')) return;
  if (ytStyleElement && document.contains(ytStyleElement)) return;
  ytStyleElement = document.createElement('style');
  ytStyleElement.setAttribute('type', 'text/css');
  ytStyleElement.textContent = `
    /* 1. Ensure YouTube scrolling is NEVER locked by anti-adblock dialogs
          Only unlock when an enforcement dialog is present and NEVER in fullscreen
          (forcing overflow-y: scroll on html causes a white right-edge scrollbar strip in fullscreen) */
    html:has(ytd-enforcement-message-view-model, ytd-enforcement-message-renderer):not(:fullscreen):not(:has(:fullscreen)):not(:has(ytd-watch-flexy[fullscreen])),
    html:has(ytd-enforcement-message-view-model, ytd-enforcement-message-renderer):not(:fullscreen):not(:has(:fullscreen)):not(:has(ytd-watch-flexy[fullscreen])) body {
      overflow-y: auto !important;
    }

    /* 2. Hide anti-adblock enforcement dialogs, backdrops & interruption toasts (NEVER hide ytd-popup-container or ytd-miniplayer!)
          NOTE: NEVER set display:none directly on ytd-enforcement-message-view-model because Chs() ("p.h_" in m=kevlar_base_module)
          checks getComputedStyle(document.getElementsByTagName("ytd-enforcement-message-view-model")[0]).display === "none"! */
    ytd-enforcement-message-view-model,
    ytd-enforcement-message-renderer {
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
      max-height: 0 !important;
      max-width: 0 !important;
      overflow: hidden !important;
      position: fixed !important;
      top: -9999px !important;
      left: -9999px !important;
      z-index: -9999 !important;
    }

    snackbar-view-model:has(a[href*="support.google.com"]),
    snackbar-view-model:has(a[href*="answer"]),
    snackbar-view-model:has(#feedback),
    snackbar-view-model:has(.snackbarViewModelEngagementBarWrapper),
    .ytSnackbarContainerOpened:has(.snackbarViewModelEngagementBarWrapper),
    .snackbarViewModelEngagementBarWrapper,
    .toast-button.style-scope.yt-notification-action-renderer,
    #toast:has(> #text-container > yt-formatted-string#text.yt-notification-action-renderer),
    .ytSnackbarContainerOpened:has(> .snackbarViewModelSwipeable > .snackbarViewModelEngagementBarWrapper),
    tp-yt-paper-toast#toast:has(a[href*="3037019"]),
    tp-yt-paper-toast:has(a[href*="answer"]),
    tp-yt-paper-toast:has(a[href*="support.google.com"]),
    tp-yt-paper-toast:has(#feedback),
    ytd-notification-action-renderer:has(a[href*="answer"]),
    ytd-notification-action-renderer:has(a[href*="support.google.com"]),
    ytd-notification-action-renderer:has(#feedback),
    tp-yt-paper-dialog:not(.ytd-miniplayer):not(:has(#player-container)):has(ytd-enforcement-message-view-model),
    tp-yt-paper-dialog:not(.ytd-miniplayer):not(:has(#player-container)):has(ytd-enforcement-message-renderer),
    tp-yt-paper-dialog:not(.ytd-miniplayer):not(:has(#player-container)):has(#feedback.ytd-enforcement-message-view-model),
    tp-yt-paper-dialog:not(.ytd-miniplayer):not(:has(#player-container)):has(ytd-mealbar-promo-renderer),
    tp-yt-paper-dialog:not(.ytd-miniplayer):not(:has(#player-container)):has(yt-mealbar-promo-renderer),
    tp-yt-paper-dialog:not(.ytd-miniplayer):not(:has(#player-container)):has(yt-upsell-dialog-renderer),
    tp-yt-paper-dialog:not(.ytd-miniplayer):not(:has(#player-container)):has(ytd-upsell-dialog-renderer),
    tp-yt-paper-dialog:not(.ytd-miniplayer):not(:has(#player-container)):has(ytd-single-option-survey-renderer),
    tp-yt-paper-dialog:has(ytd-enforcement-message-view-model) ~ tp-yt-iron-overlay-backdrop,
    tp-yt-paper-dialog:has(ytd-enforcement-message-renderer) ~ tp-yt-iron-overlay-backdrop,
    tp-yt-iron-overlay-backdrop:has(~ ytd-popup-container tp-yt-paper-dialog ytd-enforcement-message-view-model),
    tp-yt-iron-overlay-backdrop:has(~ ytd-popup-container tp-yt-paper-dialog ytd-enforcement-message-renderer),
    ytd-mealbar-promo-renderer,
    yt-mealbar-promo-renderer {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
      height: 0 !important;
    }

    /* 2. AdGuard-grade YouTube Banner, Masthead, In-feed, Grid, and Overlay Ad Hiding */
    /* NOTE: NEVER apply display:none to .ytp-ad-module or .ytp-ad-player-overlay!
       YouTube's player checks getComputedStyle(.ytp-ad-module).display === 'none' as an
       anti-adblock bait check, and hiding .ytp-ad-player-overlay gives the skip button 0x0 dimensions. */
    #masthead-ad,
    ytd-ad-slot-renderer,
    ytd-in-feed-ad-layout-renderer,
    ytd-banner-promo-renderer,
    .ytd-promoted-video-renderer,
    ytd-statement-banner-renderer,
    ytd-action-companion-ad-renderer,
    ytd-companion-ad-renderer,
    ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-ads"],
    ytd-rich-item-renderer:has(ytd-ad-slot-renderer),
    ytd-rich-item-renderer:has(ytd-in-feed-ad-layout-renderer),
    ytd-rich-section-renderer:has(ytd-statement-banner-renderer),
    ytd-rich-section-renderer:has(ytd-brand-video-singleton-renderer),
    ytd-reel-video-renderer:has(ytd-ad-slot-renderer),
    .ytp-ad-overlay-container,
    .ytp-ad-overlay-slot,
    .ytp-ad-image-overlay,
    .ytp-ad-text-overlay,
    .ytp-ad-action-interstitial,
    .ytp-ad-action-interstitial-background,
    .ytp-ad-action-interstitial-slot,
    .ytp-ad-player-overlay-flyout-cta,
    .ytp-ad-endscreen-element,
    .ytp-ad-companion-slot,
    .ytp-ad-message-container,
    #player-ads,
    ytd-promoted-sparkles-web-renderer,
    ytd-display-ad-renderer,
    #items.ytd-ad-slot-renderer,
    ytd-brand-video-singleton-renderer,
    ytd-compact-promoted-video-renderer,
    ytd-compact-promoted-item-renderer,
    ytd-promoted-sparkles-text-search-renderer,
    ytd-brand-video-shelf-renderer,
    ytd-primetime-promo-renderer,
    ytd-merch-shelf-renderer,
    ytd-ad-hover-text-button-renderer,
    ytd-badge-supported-renderer:has(.badge-style-type-ad),
    ytd-video-masthead-ad-v3-renderer {
      display: none !important;
      height: 0 !important;
      min-height: 0 !important;
      max-height: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }

    /* 3. Prevent fake anti-adblock error screen (Error 282054944 "Đã xảy ra lỗi. Vui lòng thử lại sau")
          from covering #movie_player or hiding the video container! */
    #error-screen:has(ytd-enforcement-message-view-model),
    #error-screen:has(ytd-enforcement-message-renderer),
    #error-screen:has(a[href*="support.google.com"]),
    yt-playability-error-supported-renderers:has(a[href*="support.google.com"]),
    yt-playability-error-supported-renderers:has(ytd-enforcement-message-view-model),
    ytd-watch-flexy:has(#movie_player video[src]) #error-screen,
    ytd-watch-flexy:has(#movie_player video[src]) #player-error-message-container,
    ytd-watch-flexy:has(#movie_player video[src]) yt-playability-error-supported-renderers,
    #movie_player:has(video[src]) .ytp-error {
      display: none !important;
      visibility: hidden !important;
      opacity: 0 !important;
      pointer-events: none !important;
      z-index: -1 !important;
    }

    ytd-watch-flexy:has(#movie_player video[src]) #player-container-outer,
    ytd-watch-flexy:has(#movie_player video[src]) #player-container-inner,
    ytd-watch-flexy:has(#movie_player video[src]) #player-container,
    ytd-watch-flexy:has(#movie_player video[src]) #ytd-player,
    ytd-watch-flexy:has(#movie_player video[src]) #container.ytd-player,
    #movie_player:has(video[src]),
    #movie_player:has(video[src]) .html5-video-container,
    #movie_player video.html5-main-video[src] {
      display: block !important;
      visibility: visible !important;
      opacity: 1 !important;
    }
  `;
  (document.head || document.documentElement).appendChild(ytStyleElement);
}

function restoreBlockedElements() {
  try {
    const blockedElements = document.querySelectorAll('[data-ad-blocked="true"]');
    blockedElements.forEach(el => {
      el.removeAttribute('data-ad-blocked');
      el.style.display = '';
      el.style.visibility = '';
      el.style.pointerEvents = '';
      el.style.opacity = '';
    });
  } catch(e) {}
}

// Set attribute on <html> element so inject.js can read it and handle CSS injection
function updateEnabledState(enabled, disabledDomains) {
  const host = window.location.hostname.toLowerCase();
  const isYt = host.includes('youtube.com') || host.includes('youtu.be');
  customWhitelistedDomains = disabledDomains || [];
  const isWhitelisted = customWhitelistedDomains.some(domain => host === domain || host.endsWith('.' + domain) || domain.endsWith('.' + host));
  const newState = (enabled !== false) && !isWhitelisted;
  
  currentEnabledState = newState;
  try {
    if (typeof sessionStorage !== 'undefined') {
      if (isYt) {
        // Never leave extension keys in YouTube's sessionStorage where BotGuard can enumerate them
        sessionStorage.removeItem('__webshield_enabled__');
        sessionStorage.removeItem('__webshield_disabled_domains__');
      } else {
        sessionStorage.setItem('__webshield_enabled__', newState ? 'true' : 'false');
        sessionStorage.setItem('__webshield_disabled_domains__', JSON.stringify(customWhitelistedDomains));
      }
    }
  } catch (e) {}
  if (!isYt && document.documentElement) {
    document.documentElement.setAttribute('data-anti-popunder-enabled', newState ? 'true' : 'false');
  }
  
  // Broadcast state to main world (inject.js)
  // On YouTube, ONLY use CustomEvent (never window.postMessage) to prevent YouTube telemetry listeners from detecting extension messages
  if (!isYt) {
    window.postMessage({ type: 'ANTI_POPUP_STATE_CHANGE', enabled: newState }, '*');
  }
  try {
    document.dispatchEvent(new CustomEvent('anti-popup-state-change', { detail: { enabled: newState } }));
  } catch (e) {}
  
  const styleTag = document.getElementById('anti-popunder-adblock-css');
  
  if (newState) {
    if (isYt) {
      if (!ytStyleElement || !document.contains(ytStyleElement)) {
        injectYouTubeAdBlockCSS();
      }
    } else if (!isCurrentPageWhitelisted()) {
      if (!styleTag) {
        injectAdBlockCSS();
      }
      refreshDynamicCosmetics();
    }
  } else {
    if (styleTag) styleTag.remove();
    if (ytStyleElement) {
      try { ytStyleElement.remove(); } catch (e) {}
      ytStyleElement = null;
    }
    const dynTag = document.getElementById('adblock-max-dynamic-cosmetics');
    if (dynTag) dynTag.remove();
    restoreBlockedElements();
  }
}

// Synchronously inject CSS immediately at document_start only if enabled
if (currentEnabledState) {
  if (window.location.hostname.includes('youtube.com')) {
    injectYouTubeAdBlockCSS();
  } else if (!isCurrentPageWhitelisted()) {
    injectAdBlockCSS();
  }
}

    // Get initial state and watch for updates
    if (isContextValid()) {
      try {
        chrome.storage.local.get(['enabled', 'disabledDomains'], (result) => {
          const isEnabled = result.enabled !== false; // true by default
          const disabledDomains = result.disabledDomains || [];
          updateEnabledState(isEnabled, disabledDomains);
        });
      } catch (e) {}

      try {
        chrome.storage.onChanged.addListener((changes, areaName) => {
          if (areaName === 'local') {
            if (changes.enabled || changes.disabledDomains) {
              const isEnabled = changes.enabled ? (changes.enabled.newValue !== false) : currentEnabledState;
              const disabledDomains = changes.disabledDomains ? (changes.disabledDomains.newValue || []) : customWhitelistedDomains;
              updateEnabledState(isEnabled, disabledDomains);
            }
          }
        });
      } catch (e) {}

    }

    // Stealth capture-phase CustomEvent bridge for YouTube (prevents window.postMessage leakage to page telemetry)
    document.addEventListener('__ws_internal_sync__', function onInternalSync(e) {
      if (!isContextValid()) {
        document.removeEventListener('__ws_internal_sync__', onInternalSync, true);
        return;
      }
      try {
        e.stopImmediatePropagation();
      } catch (err) {}
      const detail = e && e.detail;
      if (!detail) return;
      if (detail.type === 'REQUEST_STATE') {
        try {
          document.dispatchEvent(new CustomEvent('anti-popup-state-change', { detail: { enabled: currentEnabledState } }));
        } catch (err) {}
      } else if (detail.type === 'BLOCKED') {
        if (!currentEnabledState) return;
        reportAdBlocked(detail.url, detail.reason, detail.count);
      }
    }, true);

    // Listen for blocking events from inject.js on non-YouTube sites (via window.postMessage)
    // Self-removing listener: stops working silently if extension context dies
    function onInjectMessage(event) {
      // If extension context has died, remove this listener and stop
      if (!isContextValid()) {
        window.removeEventListener('message', onInjectMessage);
        return;
      }

      if (event.source !== window || !event.data) return;

      // Handle handshake request
      if (event.data.type === 'ANTI_POPUP_REQUEST_STATE') {
        if (!isYtDomain) {
          window.postMessage({ type: 'ANTI_POPUP_STATE_CHANGE', enabled: currentEnabledState }, '*');
        }
        return;
      }

      // Handle ad block report (sanitize untrusted page-world postMessage fields)
      if (event.data.type === 'ANTI_POPUP_BLOCKED_EVENT') {
        if (!currentEnabledState) return;
        const safeUrl = typeof event.data.url === 'string' ? event.data.url.slice(0, 300) : '';
        const safeReason = typeof event.data.reason === 'string' ? event.data.reason.slice(0, 300) : '';
        const safeCount = Math.max(1, Math.min(50, parseInt(event.data.count, 10) || 1));
        reportAdBlocked(safeUrl, safeReason, safeCount);
      }
    }
    if (!isYtDomain) {
      window.addEventListener('message', onInjectMessage);
    }

    // Clickjacking protection disabled in content.js to avoid false positives
    // inject.js now handles popup/redirect blocking with window.open override
    // and HTMLAnchorElement.prototype.click override, which is more reliable
    // and prevents legitimate movie site clicks from being blocked.

    // Dynamic ad scanner logic (to handle banners, catfish and betting ads)
    const gamblingKeywords = [
      '\\bbet\\b', 'casino', 'gamebai', 'nhacai', 'w88', 'fun88', 'fb88', 'm88', 
      '188bet', 'kubet', 'shbet', '789bet', 'jun88', 'f8bet', 'new88', 'hi88', 
      'okvip', '1xbit', '1xbet', 'vi88', 'fi88', 'ee88', 'lixi88', 'mu88',
      'loto', 'quayhu', '\\bslot\\b', 'nha-cai', 'soicau', 'keonhacai', 'bong88',
      'sv388', 'vz99', 'loto188', 'k9win', 'fabet', 'oxbet', 'debet', 'may88',
      'rr88', 'go88', 'sunwin', 'hitclub', 'rikvip', '\\bb52\\b', '789club', 'kuwin', 
      'thabet', 'bk8', '\\bk8\\b', 'j88', 'mb66', 'gk88', 'pg88', '88clb', '\\bcwin\\b', 'win88', '\\bsc88\\b',
      'lu88', 'vu88', 'man88', 'hbet', '\\bk88\\b', 'tx88', 'taixiu', 'banca', 'game-bai',
      'qq88', 'xx88', 'bet789',
      'bom88', 'gem88', 'uk88', 'net88', 'vsbet', '6789x', 'adqc', 'musicskins', 'rikvipchinhhang', 'uk88chinhhang'
    ];

    const adUrlKeywords = [
      '(?:\\b|//)adserver(?:\\b|\\.)', 'popunder', 'greatcpmgate', 'highcpmgate', 'onclickads', 
      'clktag', 'exoclick', 'eclick.vn', 'novanet.vn', 'adsterra', 'popads', 'popcash',
      'cpmrate', 'cpmnetwork', 'cpmgate', 'profitablecpm', 'profitablecpmratenetwork',
      'hilltopads', 'galaksion', 'monetag', 'admaven', 'clickadu', 'richads', 'propush',
      'popmyads', 'adtrue', 'adflex', 'syndication', 'doubleclick', 'googlesyndication',
      'googleadservices', 'ad-delivery', 'adservice', 'astrology', 'backlight', 'inless',
      '\\?ab=', '&ab=', '&rl=', '\\?rl=', 'zoneid=', 'pubid=', 'subid=', 'placement=', 'direct_link',
      'playhubconnect.com', 'cm8806.com', 'linkroyal.workers.dev',
      'abroadad.cache.wpscdn.com', 'propellerads',
      'jads.co', '9splt.com', 'yuelongyy.com', 'juicyads', 'getjuicy',
      'vast.xml', 'vpaid', '/vast/', 'vast_tag', 'vastxml', 'adxml',
      '/static/video/bn/', 'trafficjunky', 'tsyndicate', 'a-ads.com',
      '/preroll', '/midroll', '/postroll', 'streamux.top',
      'adxcontent.com', 'adxcontent', 'vl-top-adx', 'vl-main-adx', 'vl-native-adx',
      'acquirecardedsullen.com', 'acquirecarded', 'xx4999.com',
      'agileskincareunrented.com', 'agileskincareunrented', 'marvelous-respond.com', 'marvelous-respond',
      'badlandlispyippee.com', 'badlandlispyippee',
      'adqc.net', '6789x.site', 'musicskinsheader', 'musicskinscom', 'cm8806.com/motphim',
      'wpadmngr', 'wpshsdk', 'wpushsdk', 'nawpush', 'ntvpwpush', 'ntvpforever', 'tubecup\.net', 'metricswpsh',
      'capndr\.com', 'korlumo\.com', 'zog\.link', 'nereserv\.com', 'vidvas3\.com', 'amazingcontent\.site',
      'multstorage\.com', 'gstcpx\.site', 'uuidksinc\.net', 'infrapu\.sh', 'realsrv\.com', 'exosrv\.com',
      'astronautlividlyreformer', 'detectivefrozepriceless', '/get/\\d+\\?id=\\d+',
      'visariomedia', 'xbetween', 'd13k7prax1yi04', 'magnific-popup', 'video-slider', 'ad-provider', 'magsrv\.com',
      'pemsrv\\.com', 'exdynsrv', 'mayzaent\\.com', 'mnaspm\\.com', 'opoxv\\.com', 'exacdn\\.com',
      'attirecideryeah\\.com', 'cacklegrievingtank\\.com', 'gigglemagnetismunaired\\.com',
      'smartpop', 'popunder1000',
      'tapepops', 'watchadsontape', 'advertape', 'advtpe', 'tpead\\.net', 'advertisertape',
      'tapeadvertisement', 'gettapeads', 'tapeadsenjoyer', 'tapelovesads', 'highrevenuecpm',
      'facesnotebook', 'fc2ppv\\.buzz', '0i0i0i0\\.com', 'adspyglass', 'shoukigaigo', 'onclkds', 'adcash', 'mavrtracktor',
      'javhdhello\\.com', '\\/h5\\/files\\/overlay\\/', 'excavatenearbywand\\.com',
      '\\/[0-9a-z]{2}\\/[0-9a-f]{32}\\.js'
    ];

    // Compile regexes once for high-performance scanning
    const gamblingRegex = new RegExp(gamblingKeywords.join('|'), 'i');
    const adUrlRegex = new RegExp(adUrlKeywords.join('|'), 'i');

    // Helper to check if a video is actually an ad
    function isAdVideo(video) {
      if (!video) return false;
      try {
        if (video.closest && video.closest('.fxMidWrap, .fxMidGrid, .video-ad-wrap, #catfishPcGuest, .catfish-top-container, .catfish-bottom-container, .banner-preload-container')) return true;
        if (video.classList && (video.classList.contains('fxMid') || video.classList.contains('video-ad'))) return true;

        let src = (video.src || video.getAttribute('src') || '').toLowerCase();
        const sourceEl = video.querySelector('source');
        if (sourceEl) {
          src += ' ' + (sourceEl.src || sourceEl.getAttribute('src') || '').toLowerCase();
        }
        const poster = (video.getAttribute('poster') || '').toLowerCase();
        return ['quangcao', 'adserver', 'popunder', '/static/media/pc-'].some(kw => src.includes(kw) || poster.includes(kw)) ||
               gamblingRegex.test(src) || gamblingRegex.test(poster) ||
               adUrlRegex.test(src) || adUrlRegex.test(poster);
      } catch(e) {
        return false;
      }
    }

    // Helper nhận diện ranh giới tuyệt đối của video player DOM
    // Standard 1: Strict Boundary Check
    // WeakMap cache: per-element, auto-GC'd when element leaves DOM
    const _playerCache = new WeakMap();
    function _cachePlayer(el, val) { _playerCache.set(el, val); return val; }
    function isInsideVideoPlayer(el) {
      if (!el || el === document || el === document.body || el === document.documentElement) return false;
      if (isWhitelistedUserscriptUi(el)) return _cachePlayer(el, true);
      if (_playerCache.has(el)) return _playerCache.get(el);
      try {
        // Known ad overlays that inject inside player containers must NOT be protected
        if (el.closest && el.closest(
          '#nuevoa, #anuevo, #aclose, .nva-center, .nva-midroll, .nva-preroll, .nva-banner, ' +
          '.vast_clickthrough_layer, .midroll_back, .fluid_vpaid_slot, ' +
          '.vjs-preroll, .vjs-ad-container, .vjs-ad-overlay, ' +
          '.fxPane, #fxStartPane, .fxPaneBody, .fxPaneClose, .fxFallback, ' +
          'iframe[src*="html.php"], iframe[src*="start_html"], iframe[src*="pause_html"], ' +
          'div:has(> iframe[src*="html.php"]), div:has(> .fxPane), ' +
          '[data-cl-spot], [data-cl-overlay], [data-clocid], .video-ad-overlay, ' +
          'div[id*="player_one_ad"], div[id*="player_one"][class*="ad"]'
        )) return _cachePlayer(el, false);

        const tag = el.tagName ? el.tagName.toLowerCase() : '';
        // 1. Bản thân là thẻ <video>, <audio>, <source>, <track>
        if (tag === 'video' || tag === 'audio' || tag === 'source' || tag === 'track') return _cachePlayer(el, true);

        // 2. Bản thân là <iframe> chứa player (youtube, drive, stream, embed, v.v.)
        if (tag === 'iframe') {
          const src = (el.src || el.getAttribute('data-src') || '').toLowerCase();
          if (/html\.php|start_html|pause_html|aid=|adv_/.test(src)) return _cachePlayer(el, false);
          if (/youtube|youtu\.be|youtube-nocookie|drive\.google|player|embed|stream|video|watch|film|movie|vids|hls|m3u8|mp4|halim|hotp|2embed|vidsrc|superembed|play|media/i.test(src)) {
            return _cachePlayer(el, true);
          }
        }

        // 3. Nằm bên trong bất kỳ container nào có class/id/thuộc tính chứa:
        // "player", "video", "jwplayer", "vjs", "plyr", "artplayer", "dplayer", "xgplayer", "fluid_player", "media"
        if (el.closest) {
          const inPlayerContainer = el.closest(
            'video, audio, ' +
            '[class*="player" i], [id*="player" i], [data-player], ' +
            '[class*="video" i], [id*="video" i], ' +
            '[class*="jwplayer" i], [id*="jwplayer" i], [class*="jw-" i], ' +
            '[class*="vjs" i], [id*="vjs" i], [data-vjs-player], ' +
            '[class*="plyr" i], [id*="plyr" i], ' +
            '[class*="artplayer" i], [id*="artplayer" i], [class*="art-" i], ' +
            '[class*="dplayer" i], [id*="dplayer" i], ' +
            '[class*="xgplayer" i], [id*="xgplayer" i], [class*="xg-" i], ' +
            '[class*="fluid_player" i], [id*="fluid_player" i], ' +
            '[class*="media" i], [id*="media" i], ' +
            '.html5-video-player, [class*="ytp-" i], #movie_player, #edgeplayer-root, ' +
            '[class*="screen-box" i], [id*="playBox" i], [class*="aspect-video" i], ' +
            '#playleft, [id*="playleft" i], .MacPlayer, [class*="MacPlayer" i]'
          );
          if (inPlayerContainer) return _cachePlayer(el, true);
        }

        // 4. Hoặc là sibling trực tiếp nằm chung container cha với thẻ <video>
        // hoặc bất kỳ cha nào (depth < 10) có chứa thẻ <video> hoặc có class/id liên quan player
        let p = el.parentElement;
        let depth = 0;
        while (p && p !== document.body && p !== document.documentElement && depth < 10) {
          if (p.querySelector && p.querySelector('video, audio')) {
            return _cachePlayer(el, true);
          }
          const pClass = (typeof p.className === 'string') ? p.className.toLowerCase() : '';
          const pId = getSafeId(p).toLowerCase();
          if (/player|video|jwplayer|vjs|plyr|artplayer|dplayer|xgplayer|fluid_player|media|playleft|macplayer/i.test(pClass) ||
              /player|video|jwplayer|vjs|plyr|artplayer|dplayer|xgplayer|fluid_player|media|playleft|macplayer/i.test(pId)) {
            return _cachePlayer(el, true);
          }
          p = p.parentElement;
          depth++;
        }
      } catch (e) {}
      return _cachePlayer(el, false);
    }

    // Helper to check if element is a video player, video control bar, or time/progress display
    function isVideoPlayerOrControls(el) {
      if (!el || el === document || el === document.body || el === document.documentElement) return false;
      try {
        if (el.closest && el.closest('#nuevoa, #anuevo, #aclose, .nva-center, .nva-midroll, .vast_clickthrough_layer, .midroll_back, .fluid_vpaid_slot, .fxPane, #fxStartPane, iframe[src*="html.php"], [data-cl-spot], [data-cl-overlay], [data-clocid]')) return false;
      } catch (e) {}
      if (isInsideVideoPlayer(el)) return true;
      try {
        const tag = el.tagName ? el.tagName.toLowerCase() : '';
        if (['audio', 'canvas', 'source', 'track'].includes(tag)) return true;
        if (tag === 'video' && !isAdVideo(el)) return true;
        
        if (el.querySelector) {
          const videos = el.querySelectorAll('video');
          if (videos.length > 0) {
            for (let i = 0; i < videos.length; i++) {
              if (!isAdVideo(videos[i])) return true;
            }
          } else if (el.querySelector('audio, canvas')) {
            return true;
          }
        }

        const elId = getSafeId(el).toLowerCase();
        const elClass = (typeof el.className === 'string') ? el.className.toLowerCase() : '';
        
        const keywords = [
          'player', 'video', 'control', 'jwplayer', 'plyr', 'artplayer', 'dplayer', 'vjs', 'media', 'vp-', 'ytp-',
          'time', 'progress', 'duration', 'seekbar', 'slider', 'timeline', 'halim', 'elapsed', 'scrubber', 'seek', 'track', 'thumb', 'volume', 'buffer', 'play', 'pause', 'fullscreen', 'playleft', 'macplayer'
        ];

        if (keywords.some(kw => elId.includes(kw) || elClass.includes(kw))) {
          // If it is inside or near a player container
          if (el.closest && el.closest('.jwplayer, .plyr, .video-js, .vjs-, .flowplayer, .artplayer, .dplayer, #playleft, [id*="playleft" i], .MacPlayer, [class*="MacPlayer" i], [class*="player"], [id*="player"], [class*="video"], [id*="video"]')) {
            return true;
          }
          if (elId.includes('player') || elId.includes('video') || elId.includes('control') || elClass.includes('player') || elClass.includes('video') || elClass.includes('control') || elClass.includes('time') || elClass.includes('progress') || elClass.includes('duration') || elId.includes('playleft') || elClass.includes('macplayer')) {
            return true;
          }
        }
      } catch(e) {}
      return false;
    }

    // Helper to check and guarantee absolute protection for movie banners, posters, carousels, and thumbs
    function isMovieBannerOrPoster(el) {
      if (!el || el === document || el === document.body || el === document.documentElement) return false;
      try {
        // Known ad overlays that inject inside player containers must NEVER be treated as posters/banners!
        if (el.closest && el.closest(
          '#nuevoa, #anuevo, #aclose, .nva-center, .nva-midroll, .nva-preroll, .nva-banner, ' +
          '.vast_clickthrough_layer, .midroll_back, .fluid_vpaid_slot, ' +
          '.vjs-preroll, .vjs-ad-container, .vjs-ad-overlay, ' +
          '.fxPane, #fxStartPane, .fxPaneBody, .fxPaneClose, .fxFallback, ' +
          'iframe[src*="html.php"], iframe[src*="start_html"], iframe[src*="pause_html"], ' +
          'div:has(> iframe[src*="html.php"]), div:has(> .fxPane), ' +
          '[data-cl-spot], [data-cl-overlay], [data-clocid], .video-ad-overlay, ' +
          'div[id*="player_one_ad"], div[id*="player_one"][class*="ad"]'
        )) {
          return false;
        }

        const elId = getSafeId(el).toLowerCase();
        const elClass = (typeof el.className === 'string') ? el.className.toLowerCase() : '';
        // NEVER treat elements with explicit ad markers as movie banners!
        if (/(?:^|[\s_-])(?:ad|ads|qc|popup|catfish|banner-ad|ad-banner|floater)(?:[\s_-]|$)/i.test(elClass) ||
            /(?:^|[\s_-])(?:ad|ads|qc|popup|catfish|banner-ad|ad-banner)(?:[\s_-]|$)/i.test(elId)) {
          return false;
        }

        // 1. Content Class / ID Whitelist
        const contentKeywords = ['poster', 'thumb', 'cover', 'movie', 'film', 'episode', 'server', 'play-list', 'list-ep', 'tap', 'halim', 'tray', 'swiper', 'carousel', 'slider', 'trailer', 'detail', 'lozad', 'preview'];
        if (contentKeywords.some(kw => elId.includes(kw) || elClass.includes(kw))) {
          return true;
        }

        if (el.closest && el.closest(
          '.movie-banner, .film-banner, .hero-banner, .banner-film, .film-poster, .movie-poster, ' +
          '.poster-film, .film-item, .movie-item, .tray-item, .carousel-item, .swiper, .swiper-wrapper, .swiper-slide, ' +
          '.halim-item, .flw-item, .film_info, [class*="banner-slider"], [class*="hero-banner"], ' +
          '[class*="film-banner"], [class*="movie-banner"], [class*="video-slider"], [id*="video-slider"], ' +
          '[class*="film-item"], [class*="movie-item"], [class*="film-poster"], [class*="movie-poster"], ' +
          '[class*="hero-anim"], .movie-backdrop, .film-backdrop, [class*="hero-backdrop"], ' +
          '.carousel, .slider, .swiper, .slick-slider, .owl-carousel, [class*="poster"], [id*="poster"], ' +
          '[class*="thumb"], [id*="thumb"], [class*="cover"], [id*="cover"], [class*="episode"], [id*="episode"], ' +
          '[class*="server"], [id*="server"], [class*="play-list"], [id*="play-list"], [class*="movie"], [id*="movie"], ' +
          '[class*="film"], [id*="film"], [class*="trailer"], [id*="trailer"], [class*="detail"], [id*="detail"], ' +
          '.watch-now-btn, .main-btn, .btn-episode, .module-play-list-link, .btn-play, .play-btn, .module-info-play, .module-mobile-play, .module-play-list, ' +
          '.thumb-overlay, .img-responsive, [class*="video-elem"], [class*="video-box"], [class*="video-item"], ' +
          '.thumbnail, .preview, .lozad, [class*="thumbnail"], [class*="preview"], [class*="lozad"]'
        )) {
          return true;
        }

        // 2. <img> Tag Protection: relative src, same-origin, blob/data, or valid movie image CDNs / metadata
        const tag = el.tagName ? el.tagName.toUpperCase() : '';
        if (tag === 'IMG') {
          const src = (el.src || '').toLowerCase();
          const alt = (el.getAttribute('alt') || '').toLowerCase();
          const title = (el.getAttribute('title') || '').toLowerCase();

          // Data / Blob images are internal UI/poster assets
          if (src.startsWith('data:') || src.startsWith('blob:')) return true;

          // Alt / Title metadata protection
          if (alt.includes('phim') || alt.includes('film') || alt.includes('movie') || alt.includes('tập') || alt.includes('season') || alt.includes('episode') ||
              title.includes('phim') || title.includes('film') || title.includes('movie') || title.includes('tập') || title.includes('season') || title.includes('episode')) {
            return true;
          }

          // Known legitimate movie CDN domains
          if (src.includes('animevietsub') || src.includes('phim') || src.includes('film') || src.includes('movie') || src.includes('poster') || src.includes('thumb') || src.includes('cover') || src.includes('cdn77') ||
              src.includes('tmdb.org') || src.includes('wsrv.nl') || src.includes('nguonc.com') || src.includes('phimimg.com') || src.includes('ophim') || src.includes('vsmov') || src.includes('themoviedb') ||
              src.includes('fourhoi') || src.includes('surrit') || src.includes('missav')) {
            return true;
          }

          const dataSrc = (el.getAttribute('data-src') || el.getAttribute('data-original') || '').toLowerCase();
          if (dataSrc && (dataSrc.includes('fourhoi') || dataSrc.includes('surrit') || dataSrc.includes('missav') || dataSrc.includes('cover') || dataSrc.includes('thumb'))) {
            return true;
          }

          // Same-origin image
          try {
            const imgHost = new URL(src, window.location.href).hostname.toLowerCase();
            const curHost = window.location.hostname.toLowerCase();
            if (imgHost === curHost || imgHost.endsWith('.' + curHost) || curHost.endsWith('.' + imgHost)) {
              return true;
            }
          } catch(e) {}
        }

        // 3. <a> Tag Protection: same-origin links or internal movie pathnames
        if (tag === 'A') {
          const href = (el.getAttribute('href') || '').toLowerCase();
          if (!href || href.startsWith('javascript:') || href.startsWith('#')) return true;
          try {
            const urlObj = new URL(href, window.location.href);
            const aHost = urlObj.hostname.toLowerCase();
            const curHost = window.location.hostname.toLowerCase();
            const isInternalHost = aHost === curHost || aHost.endsWith('.' + curHost) || curHost.endsWith('.' + aHost);
            const path = urlObj.pathname.toLowerCase();
            const isMoviePath = path.includes('/phim') || path.includes('/film') || path.includes('/movie') || path.includes('/tap-') || path.includes('/episode') || path.includes('/watch') || path.includes('/xem-phim');
            if (isInternalHost || isMoviePath) return true;
          } catch(e) {}
        }

        // 4. Container query for movie images or internal links
        if (el.querySelector && el.querySelector(
          'img[src*="animevietsub"], img[src*="phim"], img[src*="film"], img[src*="movie"], img[src*="poster"], img[src*="thumb"], img[src*="cover"], img[src*="cdn77"], ' +
          'img[src*="tmdb.org"], img[src*="wsrv.nl"], img[src*="nguonc.com"], img[src*="phimimg.com"], img[src*="ophim"], img[src*="vsmov"], img[src*="themoviedb"], ' +
          '[class*="poster"], [class*="thumb"], [class*="cover"], [class*="episode"], [class*="server"]'
        )) {
          return true;
        }
      } catch(e) {}
      return false;
    }

    // Helper to check if an <img> currently holds a blank/placeholder source rather than a real loaded image
    function isPlaceholderImageSrc(srcVal, pageHref) {
      if (!srcVal) return true;
      const s = String(srcVal).trim().toLowerCase();
      if (!s || s === '#' || s.startsWith('data:image/')) return true;
      if (pageHref && s === pageHref.toLowerCase()) return true;
      return /(?:^|\/)(?:blank|grey|gray|spacer|loading|placeholder|transparent|pixel|1x1|lazy|preload)\.(?:gif|png|jpe?g|webp|svg)(?:\?|$)/i.test(s);
    }

    // Hydrates lazy-loaded movie/video thumbnails (data-original / data-lazy-src / data-src / <picture> source[data-srcset])
    function isValidLazyMediaUrl(urlVal) {
      if (!urlVal) return false;
      const s = String(urlVal).trim();
      return /^(?:https?:\/\/[a-z0-9.-]+\.[a-z]{2,}\/|\/\/[a-z0-9.-]+\.[a-z]{2,}\/|\/[^/])/i.test(s);
    }

    function hydrateLazyThumbnail(img) {
      if (!currentEnabledState || isCurrentPageWhitelisted()) return;
      if (!img || img.nodeType !== 1 || img.tagName !== 'IMG') return;
      if (img.hasAttribute('data-ad-blocked') || img.hasAttribute('data-ws-lazy-hydrated')) return;
      if (!(isMovieBannerOrPoster(img) || (img.classList && (img.classList.contains('lazy') || img.classList.contains('lazyload'))))) return;
      if (img.closest && img.closest('.movv-ad, .adsbox, .ad-banner, .ad-slot, .ads-slot, ins.adsbygoogle, [data-zoneid], [data-cl-spot]')) return;
      try {
        let lazySrc = (img.getAttribute('data-original') || img.getAttribute('data-lazy-src') || img.getAttribute('data-src') || '').trim();
        let picSource = null;
        let rawSrcset = '';
        if (img.parentElement && img.parentElement.tagName === 'PICTURE') {
          picSource = img.parentElement.querySelector('source[data-srcset]');
          if (picSource) {
            rawSrcset = (picSource.getAttribute('data-srcset') || '').trim();
            const firstSrcset = rawSrcset ? rawSrcset.split(',')[0].trim().split(/\s+/)[0] : '';
            if (isValidLazyMediaUrl(firstSrcset) && !isPlaceholderImageSrc(firstSrcset, '')) {
              lazySrc = firstSrcset;
            }
          }
        }
        if (!isValidLazyMediaUrl(lazySrc) || isPlaceholderImageSrc(lazySrc, '')) return;
        const lazyLower = lazySrc.toLowerCase();
        if (adUrlRegex.test(lazyLower) || gamblingRegex.test(lazyLower)) return;

        const currentSrcAttr = (img.getAttribute('src') || '').trim();
        const pageHref = (window.location && window.location.href) || '';
        if (isPlaceholderImageSrc(currentSrcAttr, pageHref) || isPlaceholderImageSrc(img.src, pageHref)) {
          img.setAttribute('data-ws-lazy-hydrated', '1');
          if (picSource && rawSrcset && isValidLazyMediaUrl(rawSrcset.split(',')[0].trim().split(/\s+/)[0])) {
            picSource.setAttribute('srcset', rawSrcset);
          }
          img.src = lazySrc;
        }
      } catch (e) {}
    }

    // Checks a single element and its inner children to hide it if it's an ad
    function checkAndHideElement(el) {
      if (!el || el.nodeType !== 1) return;
      // Protect internal extension UI and picker elements
      if (isExtensionElement(el)) return;
      if (el.closest && el.closest('#adblock-max-target-badge, #adblock-max-target-overlay')) return;
      if (isInsideVideoPlayer(el)) return;
      if (isMovieBannerOrPoster(el)) return;

      const tag = el.tagName;
      if (tag === 'AUDIO' || tag === 'CANVAS' || tag === 'SOURCE' || tag === 'TRACK' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'SVG' || tag === 'PATH') return;
      if (tag === 'VIDEO' && !isAdVideo(el)) return;

      const isEnabled = currentEnabledState;
      if (!isEnabled) return;

      if (isCurrentPageWhitelisted()) return;

      const currentDomain = window.location.hostname;
      const tagName = tag.toLowerCase();

      // Protect interactive functional elements and episode/server buttons from being hidden
      if (['button', 'input', 'select', 'textarea', 'form'].includes(tagName)) return;
      if (el.getAttribute && el.getAttribute('role') === 'button') return;

      const elId = getSafeId(el).toLowerCase();
      const elClass = (typeof el.className === 'string') ? el.className.toLowerCase() : '';
      if (elId.includes('no-link') || elId.includes('episode') || elId.includes('server') || elId.includes('tap') || elId.includes('film') || elId.includes('movie') ||
          elClass.includes('episode') || elClass.includes('server') || elClass.includes('halim') || elClass.includes('list-ep') || elClass.includes('tap') || elClass.includes('film') || elClass.includes('movie')) return;

      // Explicit Clickadu Mobile Spot, Adsterra, ExoClick, Adxcontent & generic ad containers
      if (elId.includes('clb-spot') || elId.startsWith('__clb') || elClass.includes('clb-spot') ||
          elId.startsWith('atcontainer') || elId.includes('atcontainer') || elClass.includes('atcontainer') ||
          elClass.includes('adsbyexoclick') || elId.includes('exoclick') ||
          elId.includes('-adx') || elId.startsWith('adx') || elClass.includes('-adx') || elClass.includes('adx-') ||
          elId.includes('ad-slot') || elClass.includes('ad-slot') || elId.includes('banner-ad') || elClass.includes('banner-ad') ||
          elId.includes('catfish-ad') || elClass.includes('catfish-ad') || elId.includes('adfloat') || elClass.includes('adfloat') ||
          (el.getAttribute && (el.getAttribute('data-zoneid') || el.getAttribute('data-ad-id')))) {
        if (!el.hasAttribute('data-ad-blocked')) {
          el.setAttribute('data-ad-blocked', 'true');
          el.setAttribute('style', 'display: none !important; visibility: hidden !important; pointer-events: none !important; opacity: 0 !important;');
          const safeId = getSafeId(el);
          const identifier = safeId ? `#${safeId}` : (el.className ? `.${el.className.split(' ')[0]}` : 'ad-container');
          reportAdBlocked(identifier, 'Chặn khung chứa quảng cáo');
        }
        return;
      }

      // Helper to verify and hide an anchor tag
      const checkAnchor = (anchor) => {
        if (isMovieBannerOrPoster(anchor)) return;
        try {
          const href = anchor.href;
          if (!href || href.startsWith('javascript:') || href.startsWith('#')) return;

          let targetDomain = '';
          try {
            targetDomain = new URL(href, window.location.href).hostname;
          } catch (err) {
            return;
          }

          const cleanDom = (d) => d.replace(/^www\./i, '');
          const isExternal = targetDomain && cleanDom(targetDomain) !== cleanDom(currentDomain);
          if (!isExternal) return;

          // Check if anchor is a dummy click trap (e.g. #bb0, #bb1 with 1px / opacity 0)
          const anchorId = getSafeId(anchor).toLowerCase();
          const anchorStyle = anchor.getAttribute('style') || '';
          if (anchorId.startsWith('bb') || anchorStyle.includes('opacity:0') || anchorStyle.includes('opacity: 0') || (anchorStyle.includes('1px') && anchorStyle.includes('height'))) {
            try { anchor.remove(); } catch (e) {}
            return;
          }

          const hrefLower = href.toLowerCase();
          const matchesGambling = gamblingRegex.test(hrefLower) ||
                                  (/\d{2,}/.test(targetDomain) && (targetDomain.includes('88') || targetDomain.includes('99') || targetDomain.includes('789') || /club|bet/i.test(targetDomain))) ||
                                  targetDomain.includes('adqc') || targetDomain.includes('6789x') || targetDomain.includes('musicskins') || hrefLower.includes('no-ads-under');

          const matchesAdServer = adUrlRegex.test(hrefLower);
          const img = anchor.querySelector('img');
          const hasImage = !!img;

          let isAd = false;
          const rel = (anchor.getAttribute('rel') || '').toLowerCase();
          const hasAdAttributes = Array.from(anchor.attributes).some(attr => {
            const name = attr.name.toLowerCase();
            return name.includes('ad_id') || name.includes('ad-id') || 
                   name.includes('ad_slot') || name.includes('ad-slot');
          });

          if (matchesGambling || matchesAdServer || rel.includes('sponsored') || hasAdAttributes) {
            isAd = true;
          } else if (hasImage) {
            if (isMovieBannerOrPoster(img)) return;
            const imgSrc = (img.src || '').toLowerCase();
            const imgAlt = (img.getAttribute('alt') || '').toLowerCase();
            
            if (/\b(ads|ad)\b/i.test(imgAlt) || imgAlt.includes('quảng cáo') || imgAlt.includes('sponsor')) {
              isAd = true;
            } else if (!imgSrc.startsWith('data:') && !imgSrc.startsWith('blob:')) {
              // Explicit ad image keywords only (never rely on width/height ratios)
              const imgMatchesAd = ['quangcao', 'adserver', 'popunder'].some(kw => imgSrc.includes(kw)) ||
                                   gamblingRegex.test(imgSrc) || adUrlRegex.test(imgSrc);
              if (imgMatchesAd) {
                isAd = true;
              }
            }
          }

          if (isAd) {
            let elementToHide = anchor;
            // Only hide direct parent if it is an explicit small ad wrapper and strictly not a player/content wrapper
            const parent = anchor.parentElement;
            if (parent && parent !== document.body && parent !== document.documentElement && parent.childElementCount <= 2) {
              if (!isVideoPlayerOrControls(parent) && !isMovieBannerOrPoster(parent)) {
                const pClass = (typeof parent.className === 'string') ? parent.className.toLowerCase() : '';
                const pId = getSafeId(parent).toLowerCase();
                if (pClass === 'adsbox' || pClass === 'ad-banner' || pClass === 'catfish-ad' || pId === 'adsbox') {
                  elementToHide = parent;
                }
              }
            }

            if (!elementToHide.hasAttribute('data-ad-blocked')) {
              elementToHide.setAttribute('data-ad-blocked', 'true');
              elementToHide.setAttribute('style', 'display: none !important; visibility: hidden !important; pointer-events: none !important; opacity: 0 !important;');
              console.log('[Anti Pop-Under] Hide Ad Anchor:', href, elementToHide);

              reportAdBlocked(href, 'Ẩn banner & liên kết quảng cáo');
            }
          }
        } catch (e) {}
      };

      // Helper to verify and hide an iframe tag
      const checkIframe = (iframe) => {
        if (isInsideVideoPlayer(iframe) || isVideoPlayerOrControls(iframe) || isMovieBannerOrPoster(iframe)) return;
        try {
          const src = iframe.src;
          if (!src) return;

          let targetDomain = '';
          try {
            targetDomain = new URL(src, window.location.href).hostname;
          } catch (e) {
            return;
          }

          const cleanDom = (d) => d.replace(/^www\./i, '');
          const isExternal = targetDomain && cleanDom(targetDomain) !== cleanDom(currentDomain);
          if (!isExternal) return;

          const srcLower = src.toLowerCase();
          // Never hide movie player iframes
          if (srcLower.includes('player') || srcLower.includes('embed') || srcLower.includes('stream') || srcLower.includes('video') || srcLower.includes('watch') || srcLower.includes('film') || srcLower.includes('movie') || srcLower.includes('vids') || srcLower.includes('hls') || srcLower.includes('m3u8') || srcLower.includes('mp4') || srcLower.includes('halim') || srcLower.includes('play') || srcLower.includes('hotp') || srcLower.includes('hotphim')) {
            return;
          }

          const isAdIframe = adUrlRegex.test(srcLower) ||
                             gamblingRegex.test(srcLower);

          if (isAdIframe) {
            let elementToHide = iframe;
            const parent = iframe.parentElement;
            if (parent && parent !== document.body && parent !== document.documentElement && parent.childElementCount <= 2) {
              if (!isVideoPlayerOrControls(parent) && !isMovieBannerOrPoster(parent)) {
                const pClass = (typeof parent.className === 'string') ? parent.className.toLowerCase() : '';
                const pId = getSafeId(parent).toLowerCase();
                if (pClass === 'adsbox' || pClass === 'ad-banner' || pClass === 'catfish-ad' || pId === 'adsbox') {
                  elementToHide = parent;
                }
              }
            }

            if (!elementToHide.hasAttribute('data-ad-blocked')) {
              elementToHide.setAttribute('data-ad-blocked', 'true');
              elementToHide.setAttribute('style', 'display: none !important; visibility: hidden !important; pointer-events: none !important; opacity: 0 !important;');
              console.log('[Anti Pop-Under] Hide Ad Iframe:', src, elementToHide);

              reportAdBlocked(src, 'Ẩn khung quảng cáo');
            }
          }
        } catch(e) {}
      };

      // Helper to verify and hide an ad video tag
      const checkVideo = (video) => {
        if (video.hasAttribute('data-ad-blocked')) return;
        if (isInsideVideoPlayer(video) || isVideoPlayerOrControls(video) || isMovieBannerOrPoster(video)) return;
        try {
          if (isAdVideo(video)) {
            let elementToHide = video;
            const parent = video.parentElement;
            if (parent && parent !== document.body && parent !== document.documentElement && parent.childElementCount <= 2) {
              if (!isVideoPlayerOrControls(parent) && !isMovieBannerOrPoster(parent) && !isInsideVideoPlayer(parent)) {
                const pClass = (typeof parent.className === 'string') ? parent.className.toLowerCase() : '';
                if (pClass.includes('video-ad-wrap') || pClass.includes('catfish')) {
                  elementToHide = parent;
                }
              }
            }

            if (!elementToHide.hasAttribute('data-ad-blocked')) {
              elementToHide.setAttribute('data-ad-blocked', 'true');
              elementToHide.setAttribute('style', 'display: none !important; visibility: hidden !important; pointer-events: none !important; opacity: 0 !important;');
              console.log('[Anti Pop-Under] Hide Ad Video:', video.src, elementToHide);
              
              reportAdBlocked(video.src || 'video-ad', 'Ẩn video quảng cáo');
            }
          }
        } catch (e) {}
      };

      // Helper to verify and hide an img tag (safely ignores base64/blob)
      const checkImg = (img) => {
        if (img.hasAttribute('data-ad-blocked')) return;
        hydrateLazyThumbnail(img);
        if (isMovieBannerOrPoster(img)) return;
        try {
          const src = (img.src || '').toLowerCase();
          const alt = (img.getAttribute('alt') || '').toLowerCase();
          
          let imgMatchesAd = false;
          if (/\b(ads|ad)\b/i.test(alt) || alt.includes('quảng cáo') || alt.includes('sponsor')) {
            imgMatchesAd = true;
          } else if (!src.startsWith('data:') && !src.startsWith('blob:')) {
            imgMatchesAd = ['quangcao', 'adserver', 'popunder'].some(kw => src.includes(kw)) ||
                           gamblingRegex.test(src) || adUrlRegex.test(src);
          }
                               
          if (imgMatchesAd) {
            let elementToHide = img;
            const parent = img.parentElement;
            if (parent && parent !== document.body && parent !== document.documentElement && parent.childElementCount <= 2) {
              if (!isVideoPlayerOrControls(parent) && !isMovieBannerOrPoster(parent)) {
                const pClass = (typeof parent.className === 'string') ? parent.className.toLowerCase() : '';
                const pId = getSafeId(parent).toLowerCase();
                if (pClass === 'adsbox' || pClass === 'ad-banner' || pClass === 'catfish-ad' || pId === 'adsbox') {
                  elementToHide = parent;
                }
              }
            }

            if (!elementToHide.hasAttribute('data-ad-blocked')) {
              elementToHide.setAttribute('data-ad-blocked', 'true');
              elementToHide.setAttribute('style', 'display: none !important; visibility: hidden !important; pointer-events: none !important; opacity: 0 !important;');
              console.log('[Anti Pop-Under] Hide Ad Image:', src, elementToHide);
            }
          }
        } catch (e) {}
      };

      // Helper to hide explicit ad elements by aria-label
      const hideExplicitAd = (el) => {
        if (!el || el.hasAttribute('data-ad-blocked')) return;
        try {
          if (isVideoPlayerOrControls(el)) return;
          const ariaLabel = (el.getAttribute('aria-label') || '').toLowerCase();
          const title = (el.getAttribute('title') || '').toLowerCase();
          if (ariaLabel === 'quảng cáo' || ariaLabel.includes('quảng cáo ') || ariaLabel.includes('sponsor') || title === 'quảng cáo' || title.includes('quảng cáo ') || title.includes('sponsor')) {
            el.setAttribute('data-ad-blocked', 'true');
            el.setAttribute('style', 'display: none !important; visibility: hidden !important; pointer-events: none !important; opacity: 0 !important;');
          }
        } catch(e) {}
      };

      // Heuristic Visual Ad Inspector (detects IAB standard banner dimensions with external redirect links)
      // Fast-path: only inspect elements containing links, deferring forced layout measurement until a suspicious link is found.
      const checkHeuristicAdBanner = (el) => {
        if (!el || el.nodeType !== 1 || el.hasAttribute('data-ad-blocked')) return;
        if (isVideoPlayerOrControls(el) || isMovieBannerOrPoster(el)) return;
        if (el.querySelector && (el.querySelector('[class*="thumb"], [class*="poster"], [class*="cover"], [class*="movie"], [class*="film"]') || (el.querySelector('img') && isMovieBannerOrPoster(el.querySelector('img'))))) return;

        try {
          const tag = el.tagName.toLowerCase();
          if (tag !== 'div' && tag !== 'a' && tag !== 'section' && tag !== 'aside') return;

          // Fast-path guard: only inspect elements that contain anchors or are anchors
          const anchors = tag === 'a' ? [el] : el.querySelectorAll('a[href]');
          if (!anchors || anchors.length === 0) return;

          const cleanDom = (d) => d.replace(/^www\./i, '');
          let hasSuspiciousLink = false;

          for (let i = 0; i < anchors.length; i++) {
            const href = anchors[i].href || '';
            if (!href || href.startsWith('javascript:') || href.startsWith('#')) continue;
            try {
              const aHost = new URL(href, window.location.href).hostname;
              if (aHost && cleanDom(aHost) !== cleanDom(window.location.hostname)) {
                const hrefLower = href.toLowerCase();
                const rel = (anchors[i].getAttribute('rel') || '').toLowerCase();
                if (gamblingRegex.test(hrefLower) || adUrlRegex.test(hrefLower) || rel.includes('sponsored')) {
                  hasSuspiciousLink = true;
                  break;
                }
              }
            } catch(err) {}
          }

          if (!hasSuspiciousLink) return;

          // Measure layout dimensions only after confirming suspicious redirect links
          const w = el.offsetWidth || el.clientWidth;
          const h = el.offsetHeight || el.clientHeight;
          if (w <= 0 || h <= 0) return;

          // Check standard IAB display ad banner dimensions (+/- 8px)
          const isIABDim = (
            (Math.abs(w - 728) <= 8 && Math.abs(h - 90) <= 8) ||   // Leaderboard
            (Math.abs(w - 970) <= 8 && Math.abs(h - 90) <= 8) ||   // Large Leaderboard
            (Math.abs(w - 970) <= 8 && Math.abs(h - 250) <= 8) ||  // Billboard
            (Math.abs(w - 300) <= 8 && Math.abs(h - 250) <= 8) ||  // Medium Rectangle (MPU)
            (Math.abs(w - 336) <= 8 && Math.abs(h - 280) <= 8) ||  // Large Rectangle
            (Math.abs(w - 160) <= 8 && Math.abs(h - 600) <= 8) ||  // Wide Skyscraper
            (Math.abs(w - 300) <= 8 && Math.abs(h - 600) <= 8) ||  // Half Page
            (Math.abs(w - 320) <= 8 && Math.abs(h - 50) <= 8)  ||  // Mobile Leaderboard
            (Math.abs(w - 320) <= 8 && Math.abs(h - 100) <= 8)     // Large Mobile Banner
          );

          if (!isIABDim) return;

          el.setAttribute('data-ad-blocked', 'true');
          el.setAttribute('style', 'display: none !important; visibility: hidden !important; pointer-events: none !important; opacity: 0 !important;');
          console.log('[Heuristic Inspector] Blocked IAB display banner:', `${w}x${h}`, el);
        } catch(e) {}
      };

      // Verify element itself
      if (tagName === 'a') {
        checkAnchor(el);
      } else if (tagName === 'iframe') {
        checkIframe(el);
      } else if (tagName === 'img') {
        checkImg(el);
      } else if (tagName === 'video') {
        checkVideo(el);
      }
      hideExplicitAd(el);
      checkHeuristicAdBanner(el);

      // Verify children only if element has child elements
      if (el.childElementCount > 0) {
        el.querySelectorAll('a').forEach(checkAnchor);
        el.querySelectorAll('iframe').forEach(checkIframe);
        el.querySelectorAll('img').forEach(checkImg);
        el.querySelectorAll('video').forEach(checkVideo);
        el.querySelectorAll('[aria-label*="uảng cáo" i], [aria-label*="ponsor" i], [title*="uảng cáo" i], [title*="ponsor" i]').forEach(hideExplicitAd);
      }
    }

    // Helper to detect ad close buttons (e.g. <button aria-label="Đóng">✕</button>)
    function isAdCloseButton(el) {
      if (!el) return false;
      try {
        const aria = (el.getAttribute('aria-label') || '').toLowerCase();
        if (aria === 'đóng' || aria === 'close' || aria === 'tắt' || aria.includes('đóng quảng cáo') || aria.includes('close ad')) return true;
        const text = (el.innerText || el.textContent || '').trim();
        if (text === '✕' || text === '×' || text === 'X' || text.toLowerCase() === 'close' || text.toLowerCase() === 'đóng') {
          return true;
        }
      } catch(e) {}
      return false;
    }

    function isCrossSiteAffiliateUrl(urlStr) {
      if (!urlStr || typeof urlStr !== 'string') return false;
      try {
        const curH = (window.location && window.location.hostname ? window.location.hostname : '').toLowerCase();
        if (/(?:^|\.)(?:tiktok\.com|shopee\.vn|lazada\.vn)$/i.test(curH)) return false;
        const parsed = new URL(urlStr, window.location.href);
        const h = parsed.hostname.toLowerCase();
        if (/(?:^|\.)(?:vt\.tiktok\.com|vm\.tiktok\.com|s\.shopee\.vn|shope\.ee|shp\.ee|s\.lazada\.vn|c\.lazada\.vn|go\.isclix\.com|fast\.accesstrade\.com\.vn)$/i.test(h)) {
          return true;
        }
        if (/(?:^|\.)tiktok\.com$/i.test(h) && /^\/(?:t|Z[A-Za-z0-9]+)/.test(parsed.pathname)) {
          return true;
        }
        if (h === 't.co' && !/(?:^|\.)(?:twitter\.com|x\.com)$/i.test(curH)) {
          return true;
        }
      } catch (e) {}
      return false;
    }

    // Smart Player Blur & Ad-Overlay Cleaner
    // Strictly protects ALL player buttons, control bars, seekbars/progress bars, sliders, subtitles, and dynamic posters.
    function cleanPlayerBlurOverlays() {
      if (isYtDomain || !currentEnabledState || isCurrentPageWhitelisted() || isTargetPickerActive) return;
      if (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement) return;

      // Tier 1 (Hard): exact native player controls, seekbars, sliders — NEVER touch
      const NATIVE_CONTROL_SEL =
        '.plyr__controls, .plyr__progress, .plyr__menu, ' +
        '.vjs-control-bar, .vjs-progress-control, .vjs-big-play-button, ' +
        '.jw-controls, .jw-slider-time, .dplayer-controller, .dplayer-bar-wrap, ' +
        '.art-bottom, .art-controls, .art-progress, .fp-controls, .fp-timeline, ' +
        '[role="slider"], [role="progressbar"], input[type="range"]';

      // Tier 2 (Conditional): exact native posters — protected UNLESS confirmed ad/affiliate evidence is inside
      const NATIVE_POSTER_SEL = '.plyr__poster, .vjs-poster, .jw-preview, .art-poster';

      const HARD_PROTECTED_TAGS = new Set(['video', 'audio', 'canvas', 'iframe', 'input', 'select', 'textarea']);

      try {
        const curHost = (window.location.hostname || '').toLowerCase();
        const videos = document.querySelectorAll('video');
        videos.forEach(vid => {
          if (!vid || typeof vid.getBoundingClientRect !== 'function') return;
          const vRect = vid.getBoundingClientRect();
          const inKnownPlayer = !!(vid.closest && vid.closest('.plyr, .jwplayer, .video-js, .dplayer, .artplayer, .kt-player, .fp-player, #player, .video-player'));
          const isMainPlayer = (vRect.width >= 200 && vRect.height >= 120) || inKnownPlayer;
          if (!isMainPlayer) return;

          // Step A: Unblur main <video> only when filter contains blur(
          const vStyle = window.getComputedStyle(vid);
          const vFilter = (vStyle && (vStyle.filter || vStyle.webkitFilter)) || '';
          if (vFilter.includes('blur(')) {
            vid.style.setProperty('filter', 'none', 'important');
            vid.style.setProperty('-webkit-filter', 'none', 'important');
          }

          // Step B: Inspect overlay candidates overlapping >= 50% of player box
          const container = (vid.closest && vid.closest('.plyr, .jwplayer, .video-js, .dplayer, .artplayer, .kt-player, .fp-player, #player, .video-player')) || vid.parentElement;
          if (!container || typeof container.querySelectorAll !== 'function') return;
          const cRect = container.getBoundingClientRect();
          const baseRect = (cRect.width >= 200 && cRect.height >= 120) ? cRect : vRect;
          const baseArea = baseRect.width * baseRect.height;
          if (baseArea <= 0) return;

          const candidates = container.querySelectorAll('div, a, section');
          candidates.forEach(el => {
            if (!el || el === container || el.hasAttribute('data-ad-blocked') || isExtensionElement(el)) return;
            const tag = (el.tagName || '').toLowerCase();
            if (HARD_PROTECTED_TAGS.has(tag)) return;
            if ((el.matches && el.matches(NATIVE_CONTROL_SEL)) || (el.closest && el.closest(NATIVE_CONTROL_SEL))) return;
            if (el.querySelector && el.querySelector('video, audio, iframe, input[type="range"], [role="slider"], [role="progressbar"], ' + NATIVE_CONTROL_SEL)) return;

            const st = window.getComputedStyle(el);
            if (!st || (st.position !== 'absolute' && st.position !== 'fixed')) return;

            const r = el.getBoundingClientRect();
            const overlapW = Math.max(0, Math.min(r.right, baseRect.right) - Math.max(r.left, baseRect.left));
            const overlapH = Math.max(0, Math.min(r.bottom, baseRect.bottom) - Math.max(r.top, baseRect.top));
            if ((overlapW * overlapH) < baseArea * 0.5) return;

            const backdrop = st.backdropFilter || st.webkitBackdropFilter || '';
            const filter = st.filter || st.webkitFilter || '';
            let bgAlpha = 0;
            const bg = st.backgroundColor || '';
            const bgMatch = bg.match(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)/);
            if (bgMatch && bgMatch[1]) bgAlpha = parseFloat(bgMatch[1]);
            else if (bg.startsWith('rgb(')) bgAlpha = 1;

            const obscures = backdrop.includes('blur(') || filter.includes('blur(') || bgAlpha >= 0.25;
            if (!obscures) return;

            // Gather ad/redirect evidence (distinguish high-confidence confirmed ad/affiliate from generic external link)
            const elId = getSafeId(el).toLowerCase();
            const elCls = (typeof el.className === 'string' ? el.className : '').toLowerCase();
            const hasExplicitAdClass = /(?:ad-overlay|overlay-ad|_playeroverlay|player-ad|ads-overlay|video-ad-overlay|tiktok-overlay|blur-gate)/i.test(elId + ' ' + elCls);
            const onclickAttr = (el.getAttribute && el.getAttribute('onclick')) || '';
            const hasAdOnclick = /(?:window\.open|location\.|tiktok|shopee|lazada)/i.test(onclickAttr);

            let hasHighConfAdLink = false;
            let hasExternalLink = false;
            const links = tag === 'a' ? [el] : (el.querySelectorAll ? Array.from(el.querySelectorAll('a[href]')) : []);
            for (const a of links) {
              const href = a.getAttribute ? (a.getAttribute('href') || '') : (a.href || '');
              if (!href || href.startsWith('#') || href.startsWith('javascript:')) continue;
              if (isCrossSiteAffiliateUrl(href) || adUrlRegex.test(href.toLowerCase()) || gamblingRegex.test(href.toLowerCase())) {
                hasHighConfAdLink = true;
                break;
              }
              try {
                const linkHost = new URL(href, window.location.href).hostname.toLowerCase();
                if (linkHost && linkHost !== curHost && !linkHost.endsWith('.' + curHost)) {
                  hasExternalLink = true;
                }
              } catch (e) {}
            }

            // Tier 2: native posters survive unless confirmed high-confidence ad/affiliate evidence is inside
            const isNativePoster = (el.matches && el.matches(NATIVE_POSTER_SEL)) || (el.closest && el.closest(NATIVE_POSTER_SEL));
            if (isNativePoster && !hasHighConfAdLink && !hasAdOnclick) return;

            if (!hasExplicitAdClass && !hasAdOnclick && !hasHighConfAdLink && !hasExternalLink) return;

            el.setAttribute('data-ad-blocked', 'true');
            el.style.setProperty('display', 'none', 'important');
            el.style.setProperty('visibility', 'hidden', 'important');
            el.style.setProperty('pointer-events', 'none', 'important');
            el.style.setProperty('backdrop-filter', 'none', 'important');
            el.style.setProperty('-webkit-backdrop-filter', 'none', 'important');
            reportAdBlocked(curHost || window.location.href, 'Gỡ lớp phủ mờ/điều hướng che trình phát video');
          });
        });
      } catch (e) {}
    }

    // Mobile Sticky Edge-Banner Cleaner (catfish / floating top-or-bottom banners)
    // Strictly skips <header>, <nav>, <footer>, <form>, search/inputs, video players, and normal site nav bars.
    function cleanMobileStickyAdBanners() {
      if (isYtDomain || !currentEnabledState || isCurrentPageWhitelisted() || isTargetPickerActive) return;
      if (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement) return;
      try {
        const vw = window.innerWidth || document.documentElement.clientWidth || 0;
        const vh = window.innerHeight || document.documentElement.clientHeight || 0;
        if (vw === 0 || vh === 0) return;
        const curHost = (window.location.hostname || '').toLowerCase();
        const SKIP_LANDMARK = 'header, nav, footer, form, [role="banner"], [role="navigation"], [role="search"], .header, #header, .navbar, #navbar';
        const candidates = document.querySelectorAll('div, aside, section, a');
        candidates.forEach(el => {
          if (!el || el.hasAttribute('data-ad-blocked') || isExtensionElement(el)) return;
          if ((el.matches && el.matches(SKIP_LANDMARK)) || (el.closest && el.closest(SKIP_LANDMARK))) return;
          if (isInsideVideoPlayer(el) || isVideoPlayerOrControls(el)) return;
          if (el.querySelector && el.querySelector('video, audio, input, select, textarea, header, nav, form')) return;

          const st = window.getComputedStyle(el);
          if (!st || st.position !== 'fixed') return;
          const r = el.getBoundingClientRect();
          if (r.height < 30 || r.height > 220 || r.width < vw * 0.45) return;
          const hugsTop = r.top <= 10;
          const hugsBottom = r.bottom >= vh - 10;
          if (!hugsTop && !hugsBottom) return;

          const tag = (el.tagName || '').toLowerCase();
          const links = tag === 'a' ? [el] : (el.querySelectorAll ? Array.from(el.querySelectorAll('a[href]')) : []);
          let sameOriginLinks = 0;
          let hasAdLink = false;
          for (const a of links) {
            const href = a.getAttribute ? (a.getAttribute('href') || '') : (a.href || '');
            if (!href || href.startsWith('#') || href.startsWith('javascript:')) continue;
            const hrefLower = href.toLowerCase();
            if (isCrossSiteAffiliateUrl(href) || adUrlRegex.test(hrefLower) || gamblingRegex.test(hrefLower)) {
              hasAdLink = true;
              break;
            }
            try {
              const linkHost = new URL(href, window.location.href).hostname.toLowerCase();
              const isExt = linkHost && linkHost !== curHost && !linkHost.endsWith('.' + curHost);
              if (isExt) {
                if (a.querySelector && a.querySelector('img')) {
                  hasAdLink = true;
                  break;
                }
              } else {
                sameOriginLinks++;
              }
            } catch (e) {}
          }
          if (sameOriginLinks >= 3 && !hasAdLink) return;

          const elId = getSafeId(el).toLowerCase();
          const elCls = (typeof el.className === 'string' ? el.className : '').toLowerCase();
          const hasStickyAdName = /(?:catfish|float-ad|ad-float|sticky-ad|bottom-ad|ad-banner|ad-bar)/i.test(elId + ' ' + elCls);
          let hasAdIframe = false;
          if (el.querySelectorAll) {
            const iframes = el.querySelectorAll('iframe[src]');
            for (const ifr of iframes) {
              const iSrc = (ifr.getAttribute('src') || '').toLowerCase();
              if (adUrlRegex.test(iSrc) || gamblingRegex.test(iSrc)) { hasAdIframe = true; break; }
            }
          }
          if (!hasAdLink && !hasAdIframe && !hasStickyAdName) return;

          el.setAttribute('data-ad-blocked', 'true');
          el.style.setProperty('display', 'none', 'important');
          el.style.setProperty('visibility', 'hidden', 'important');
          el.style.setProperty('pointer-events', 'none', 'important');
          reportAdBlocked(curHost || window.location.href, 'Ẩn banner dính cạnh màn hình mobile');
        });
      } catch (e) {}
    }

    // Heuristic Overlay & Backdrop Detection (Safe Heuristic)
    // Standard 3: Lớp phủ quảng cáo bị xử lý CHỈ ĐƯỢC PHÉP khi thỏa mãn:
    // + isInsideVideoPlayer(el) === false
    // + Nằm trực tiếp dưới <body> (direct child hoặc depth <= 3)
    // + Có z-index cực cao (> 9999) nhưng hoàn toàn KHÔNG chứa <video> hay bất kỳ player UI nào trong subtree của nó
    function detectAndCleanAdOverlays() {
      if (isEmbeddedPlayerFrame || !currentEnabledState || isCurrentPageWhitelisted() || isTargetPickerActive) return;
      if (window.location.hostname.includes('youtube.com')) return;

      try {
        const vw = window.innerWidth || document.documentElement.clientWidth || 0;
        const vh = window.innerHeight || document.documentElement.clientHeight || 0;
        if (vw === 0 || vh === 0) return;
        const viewportArea = vw * vh;

        // Chỉ quét các phần tử ở tầng nông có đặc điểm là overlay/backdrop/modal/catfish/ad wrapper
        const overlays = document.querySelectorAll(
          'body > [class*="overlay" i], body > [class*="backdrop" i], body > [class*="modal" i], body > [class*="popup" i], ' +
          'body > [class*="catfish" i], body > [class*="ad-" i], body > [class*="-ad" i], body > [id*="overlay" i], body > [id*="backdrop" i], body > [id*="popup" i], body > [id*="catfish" i], body > [id*="ad-" i], ' +
          'body > [id*="adFloat" i], body > [id*="floatAd" i], body > [class*="adFloat" i], body > [class*="floatAd" i], ' +
          'body > dialog, body > ins, ' +
          'body > * > [class*="overlay" i], body > * > [class*="backdrop" i], body > * > [class*="catfish" i], body > * > [class*="modal" i], body > * > [class*="popup" i]'
        );
        overlays.forEach(el => {
          if (!el || !el.isConnected) return;
          // Protect extension elements (target picker overlay, badge, etc.)
          if (isExtensionElement(el)) return;
          if (el.hasAttribute('data-ad-blocked')) return;

          // 1. NGUYÊN TẮC BẤT KHẢ XÂM PHẠM VỚI VIDEO PLAYER & PHIM
          if (isVideoPlayerOrControls(el) || isInsideVideoPlayer(el)) return;
          if (isMovieBannerOrPoster(el)) return;

          const tag = el.tagName ? el.tagName.toLowerCase() : '';
          if (['video', 'audio', 'nav', 'header', 'footer', 'main', 'form', 'table', 'tbody'].includes(tag)) return;

          // Bỏ qua nếu nằm trong các cấu trúc giao diện trang hợp lệ
          if (el.closest('form, nav, header, footer, [class*="login" i], [class*="auth" i], [class*="account" i], [id*="login" i], [id*="auth" i], [class*="server" i], [class*="episode" i], [id*="episodes" i], [class*="list-ep" i]')) {
            return;
          }

          // 2. KIỂM TRA ĐỘ SÂU DƯỚI <body>: Direct child hoặc depth <= 3
          let depth = 0;
          let curr = el;
          while (curr && curr !== document.body && curr !== document.documentElement) {
            depth++;
            curr = curr.parentElement;
          }
          if (depth > 3) return;

          // 3. COMPUTED STYLES & Z-INDEX CỰC CAO (> 9999)
          const style = window.getComputedStyle(el);
          const pos = style.position;
          if (pos !== 'fixed' && pos !== 'absolute') return;

          const zIndex = parseInt(style.zIndex, 10);
          const elClass = (typeof el.className === 'string') ? el.className.toLowerCase() : '';
          const elId = getSafeId(el).toLowerCase();

          const isKnownBackdropClass = elClass.includes('ad-overlay') || elClass.includes('overlay-ad') || elClass.includes('ad-backdrop') || elClass.includes('popup-backdrop') || elClass.includes('modal-backdrop') || elClass.includes('catfish') || elId.includes('ad-overlay') || elId.includes('overlay-ad') || elId.includes('ad-backdrop');

          // Phải có z-index cực cao (> 9999) hoặc là class backdrop rác đã biết
          const isExtremeHighZ = !isNaN(zIndex) && zIndex > 9999;
          if (!isExtremeHighZ && !isKnownBackdropClass) return;

          const rect = el.getBoundingClientRect();
          const area = rect.width * rect.height;
          const coversMostViewport = area >= (viewportArea * 0.85);
          const isFullInset = (rect.top <= 5 && rect.left <= 5 && rect.bottom >= (vh - 5) && rect.right >= (vw - 5));

          if (!coversMostViewport && !isFullInset && !isKnownBackdropClass) return;

          // 4. SUBTREE SAFE CHECK: Hoàn toàn KHÔNG chứa <video> hay bất kỳ player UI nào trong subtree của nó
          if (el.querySelector('video, audio, [class*="player" i], [id*="player" i], [class*="video" i], [id*="video" i], [class*="jw" i], [class*="vjs" i], [class*="art" i], [class*="plyr" i], [class*="dplayer" i], [class*="xg" i], [class*="media" i], iframe')) {
            return;
          }

          // Không được chứa các trường nhập liệu tương tác (login dialog, search modal)
          if (el.querySelector('input:not([type="hidden"]), select, textarea, form button[type="submit"]')) {
            return;
          }

          // Không được chứa thumbnail, poster phim hoặc danh sách tập phim
          if (el.querySelector('[class*="poster" i], [class*="thumb" i], [class*="cover" i], [class*="movie" i], [class*="film" i], [class*="episode" i], [class*="server" i], [class*="halim" i], [class*="list-ep" i]')) {
            return;
          }

          // Kiểm tra văn bản: thông báo thật (> 300 ký tự không có từ khóa QC)
          const text = (el.textContent || '').trim();
          const hasAdKeyword = /quảng cáo|quang cao|advertisement|sponsor|cá cược|nhà cái|tải game|đặt cược|casino|game bài|18\+|nohu|bắn cá/i.test(text) ||
                               elClass.includes('ad-') || elClass.includes('ad_') || elClass.includes('ads-') || elClass.includes('qc') || elId.includes('ad') || elId.includes('qc');

          if (text.length > 300 && !hasAdKeyword) {
            return;
          }

          // Kiểm tra liên kết bên trong
          const links = el.querySelectorAll('a');
          let hasExternalOrAdLink = false;
          let hasSameOriginLink = false;

          for (let i = 0; i < links.length; i++) {
            const a = links[i];
            const href = a.href || '';
            if (!href || href.startsWith('javascript:') || href === '#' || href.startsWith('#')) continue;
            try {
              const urlObj = new URL(href, window.location.href);
              if (urlObj.hostname !== window.location.hostname) {
                hasExternalOrAdLink = true;
              } else {
                hasSameOriginLink = true;
              }
            } catch(e) {}
          }

          if (hasSameOriginLink && !hasExternalOrAdLink && !hasAdKeyword && !isKnownBackdropClass) {
            return;
          }

          // 5. TIÊU DIỆT LỚP PHỦ QUẢNG CÁO & PHỤC HỒI CUỘN TRANG
          el.setAttribute('data-ad-blocked', 'true');
          el.setAttribute('style', 'display: none !important; visibility: hidden !important; pointer-events: none !important; opacity: 0 !important; width: 0 !important; height: 0 !important;');
          console.log('[Anti Pop-Under] Blocked full-screen ad overlay/backdrop:', el);

          reportAdBlocked(window.location.href, 'Ẩn lớp phủ che màn hình (overlay/backdrop ads)');

          // Phục hồi khóa cuộn (restore scroll lock)
          if (document.body) {
            document.body.classList.remove('modal-open', 'no-scroll', 'overflow-hidden');
            if (document.body.style.overflow === 'hidden') document.body.style.overflow = '';
            if (document.body.style.position === 'fixed') document.body.style.position = '';
          }
          if (document.documentElement && document.documentElement.style.overflow === 'hidden') {
            document.documentElement.style.overflow = '';
            document.documentElement.classList.remove('modal-open', 'no-scroll', 'overflow-hidden');
          }

          // Dọn dẹp luôn các backdrop mồ côi (.modal-backdrop, .dx-overlay) nếu không còn modal hợp lệ
          if (!hasValidInteractiveModal()) {
            document.querySelectorAll('.modal-backdrop, .dx-overlay').forEach(mb => {
              if (!isVideoPlayerOrControls(mb) && !isInsideVideoPlayer(mb)) {
                mb.remove();
              }
            });
          }
        });
        cleanPlayerBlurOverlays();
        cleanMobileStickyAdBanners();
      } catch(e) {
        console.error('[Anti Pop-Under] Overlay detection error:', e);
      }
    }

    // Tương thích ngược
    const cleanOrphanedBackdrops = detectAndCleanAdOverlays;

    /**
     * ============================================================================
     * MODULE: ORPHAN OVERLAY & ANTI-SCROLL JANITOR (WebShield v3.6.7)
     * Dọn dẹp triệt để các tàn dư sau khi quảng cáo bị chặn:
     * 1. Khung mờ tồn dư (Empty / Orphan Backdrop Overlays) che chắn viewport.
     * 2. Nút đóng 'X' mồ côi (Orphan Close Buttons) trôi nổi ngoài player.
     * 3. Mở khóa cuộn trang tự động (Automatic Page Scroll Restoration).
     * Tuyệt đối bảo vệ Video Player DOM và chế độ Video Fullscreen.
     * ============================================================================
     */
    function isFullscreenActive() {
      return !!(
        document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.mozFullScreenElement ||
        document.msFullscreenElement
      );
    }

    function hasValidInteractiveModal() {
      try {
        const dialogs = document.querySelectorAll('dialog[open], [role="dialog"], [aria-modal="true"]');
        for (let i = 0; i < dialogs.length; i++) {
          const d = dialogs[i];
          if (!d || !d.isConnected) continue;
          if (d.hasAttribute('data-ad-blocked')) continue;
          if (isInsideVideoPlayer(d) || isVideoPlayerOrControls(d) || isMovieBannerOrPoster(d)) continue;

          // Nếu modal có chứa trường nhập liệu hợp lệ hoặc danh sách tập phim / giỏ hàng
          if (d.querySelector('input:not([type="hidden"]), select, textarea, [class*="login" i], [class*="auth" i], [class*="episode" i], [class*="server" i], [class*="cart" i]')) {
            const style = window.getComputedStyle(d);
            if (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') {
              return true;
            }
          }
        }
      } catch (e) {}
      return false;
    }

    function runOrphanOverlayAndScrollJanitor() {
      if (isEmbeddedPlayerFrame || !currentEnabledState || isCurrentPageWhitelisted() || isTargetPickerActive) return;
      if (window.location.hostname.includes('youtube.com')) return;

      // NGUYÊN TẮC BẤT KHẢ XÂM PHẠM: Nếu video đang toàn màn hình, không can thiệp
      if (isFullscreenActive()) return;

      try {
        const vw = window.innerWidth || document.documentElement.clientWidth || 0;
        const vh = window.innerHeight || document.documentElement.clientHeight || 0;
        if (vw === 0 || vh === 0) return;

        // ----------------------------------------------------------------------
        // 1. EMPTY / ORPHAN BACKDROP OVERLAY PURGE
        // ----------------------------------------------------------------------
        const backdropCandidates = document.querySelectorAll(
          'body > [class*="backdrop" i], body > [class*="overlay" i], body > [class*="modal" i], body > [class*="popup" i], body > dialog, ' +
          'body > [id*="backdrop" i], body > [id*="overlay" i], body > [id*="popup" i], ' +
          'body > * > [class*="backdrop" i], body > * > [class*="overlay" i]'
        );

        backdropCandidates.forEach(el => {
          if (!el || !el.isConnected) return;
          // Protect extension elements (target picker overlay, badge, etc.)
          if (isExtensionElement(el)) return;
          if (el.hasAttribute('data-ad-blocked')) return;

          // Bắt buộc bỏ qua video player và nội dung phim
          if (isInsideVideoPlayer(el) || isVideoPlayerOrControls(el) || isMovieBannerOrPoster(el)) return;

          const tag = el.tagName ? el.tagName.toLowerCase() : '';
          if (['video', 'audio', 'nav', 'header', 'footer', 'main', 'form'].includes(tag)) return;
          if (el.closest('form, nav, header, footer, [class*="login" i], [class*="auth" i], [class*="server" i], [class*="episode" i], [class*="player" i]')) return;

          const style = window.getComputedStyle(el);
          const pos = style.position;
          if (pos !== 'fixed' && pos !== 'absolute') return;

          const zIndex = parseInt(style.zIndex, 10);
          if (isNaN(zIndex) || zIndex < 999) return;

          // Kiểm tra kích thước bao phủ màn hình
          const rect = el.getBoundingClientRect();
          const coversFullViewport = (
            (rect.width >= vw * 0.85 && rect.height >= vh * 0.85) ||
            (rect.top <= 10 && rect.left <= 10 && rect.bottom >= (vh - 10) && rect.right >= (vw - 10))
          );
          if (!coversFullViewport) return;

          // Kiểm tra tính chất làm mờ / sương đen (translucency hoặc backdrop-filter)
          let bgAlpha = 1;
          const bg = style.backgroundColor;
          const bgMatch = bg.match(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)/);
          if (bgMatch && bgMatch[1]) {
            bgAlpha = parseFloat(bgMatch[1]);
          } else if (bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') {
            bgAlpha = 0;
          }
          const opacity = parseFloat(style.opacity);
          const hasBackdropFilter = style.backdropFilter && style.backdropFilter !== 'none';
          const isTranslucent = bgAlpha < 0.98 || opacity < 0.98 || hasBackdropFilter;
          if (!isTranslucent) return;

          // SUBTREE SAFE CHECK: Tuyệt đối không chứa video, iframe hoặc player UI
          if (el.querySelector('video, audio, iframe, [class*="player" i], [id*="player" i], [class*="video" i], [id*="video" i], [class*="jw" i], [class*="vjs" i], [class*="art" i], [class*="plyr" i]')) {
            return;
          }

          // Không chứa form tương tác hợp lệ
          if (el.querySelector('input:not([type="hidden"]), select, textarea, button[type="submit"]')) {
            return;
          }

          // KIỂM TRA TÍNH CHẤT "MỒ CÔI / RỖNG" (ORPHAN / EMPTY)
          const text = (el.textContent || '').trim();
          const hasOnlyCloseButton = (
            el.children.length <= 2 &&
            !!el.querySelector('button, [class*="close" i], [id*="close" i], [aria-label*="close" i], [class*="dismiss" i]')
          );
          const isEmptyOrphan = text.length === 0 || (text.length <= 15 && /^[✕×X\s\dCloseĐóngBỏquaSkip]+$/i.test(text)) || hasOnlyCloseButton;

          if (isEmptyOrphan) {
            el.setAttribute('data-ad-blocked', 'true');
            el.remove();
            console.log('[Janitor] Đã dọn dẹp khung mờ tồn dư (orphan backdrop):', el);
          }
        });

        // Dọn dẹp các backdrop mồ côi (.modal-backdrop, .dx-overlay) nếu không có interactive modal hợp lệ
        if (!hasValidInteractiveModal()) {
          document.querySelectorAll('.modal-backdrop, .dx-overlay').forEach(mb => {
            if (!isVideoPlayerOrControls(mb) && !isInsideVideoPlayer(mb)) {
              mb.remove();
              console.log('[Janitor] Đã dọn dẹp backdrop/overlay tồn dư:', mb);
            }
          });
        }

        // ----------------------------------------------------------------------
        // 2. ORPHAN CLOSE BUTTONS PURGE
        // ----------------------------------------------------------------------
        const closeBtnCandidates = document.querySelectorAll(
          'button[class*="close" i], button[id*="close" i], button[aria-label*="close" i], ' +
          'a[class*="close" i], a[id*="close" i], div[class*="close" i], span[class*="close" i], ' +
          '[class*="btn-close" i], [class*="popup-close" i], [class*="ad-close" i], [class*="skip-ad" i], ' +
          '[aria-label="Close" i], [aria-label="Đóng" i], [title="Close" i], [title="Đóng" i]'
        );

        closeBtnCandidates.forEach(btn => {
          if (!btn || !btn.isConnected) return;
          if (isExtensionElement(btn)) return;
          if (btn.closest && btn.closest('#adblock-max-target-badge')) return;
          if (btn.hasAttribute('data-ad-blocked')) return;

          // Bắt buộc bảo vệ video player và controls
          if (isInsideVideoPlayer(btn) || isVideoPlayerOrControls(btn) || isMovieBannerOrPoster(btn)) return;

          // Bỏ qua nếu thuộc cấu trúc hợp lệ của trang
          if (btn.closest('form, nav, header, footer, [class*="login" i], [class*="auth" i], [class*="search" i], [class*="episode" i], [class*="server" i], [class*="menu" i]')) {
            return;
          }

          const style = window.getComputedStyle(btn);
          const pos = style.position;
          const zIndex = parseInt(style.zIndex, 10);

          const isFloating = (pos === 'fixed' || pos === 'absolute') && (!isNaN(zIndex) && zIndex >= 999);
          const parent = btn.parentElement;
          const parentStyle = parent ? window.getComputedStyle(parent) : null;
          const parentFloating = parentStyle && (parentStyle.position === 'fixed' || parentStyle.position === 'absolute') && (parseInt(parentStyle.zIndex, 10) >= 999);

          if (!isFloating && !parentFloating) return;

          // Kiểm tra tính "mồ côi" của nút đóng
          const contextContainer = (parentFloating && parent !== document.body) ? parent : btn;
          const contextText = (contextContainer.textContent || '').trim();
          const hasSubstantialText = contextText.length > 30 && !/quảng cáo|advertisement|sponsor/i.test(contextText);
          if (hasSubstantialText) return;

          if (contextContainer.querySelector('input:not([type="hidden"]), select, textarea')) return;

          // Xóa nút đóng và container cha mồ côi
          btn.setAttribute('data-ad-blocked', 'true');
          if (parentFloating && parent !== document.body && parent.children.length <= 2) {
            parent.setAttribute('data-ad-blocked', 'true');
            parent.remove();
            console.log('[Janitor] Đã xóa nút đóng và wrapper mồ côi:', parent);
          } else {
            btn.remove();
            console.log('[Janitor] Đã xóa nút đóng mồ côi:', btn);
          }
        });

        // ----------------------------------------------------------------------
        // 3. AUTOMATIC PAGE SCROLL RESTORATION
        // ----------------------------------------------------------------------
        if (!hasValidInteractiveModal()) {
          const body = document.body;
          const html = document.documentElement;

          const scrollLockClasses = [
            'modal-open', 'no-scroll', 'overflow-hidden', 'popup-active',
            'has-modal', 'dialog-open', 'noscroll', 'is-locked',
            'disable-scroll', 'stop-scrolling', 'overflow-y-hidden'
          ];

          if (body) {
            scrollLockClasses.forEach(cls => {
              if (body.classList.contains(cls)) body.classList.remove(cls);
            });

            if (body.style.overflow === 'hidden' || body.style.overflowY === 'hidden') {
              body.style.overflow = '';
              body.style.overflowY = '';
            }
            if (body.style.position === 'fixed') {
              body.style.position = '';
              body.style.top = '';
              body.style.width = '';
            }

            const bodyComputed = window.getComputedStyle(body);
            if (bodyComputed.overflow === 'hidden' || bodyComputed.overflowY === 'hidden') {
              body.style.setProperty('overflow', 'auto', 'important');
              body.style.setProperty('overflow-y', 'auto', 'important');
            }
            if (bodyComputed.position === 'fixed') {
              body.style.setProperty('position', 'static', 'important');
            }
          }

          if (html) {
            scrollLockClasses.forEach(cls => {
              if (html.classList.contains(cls)) html.classList.remove(cls);
            });

            if (html.style.overflow === 'hidden' || html.style.overflowY === 'hidden') {
              html.style.overflow = '';
              html.style.overflowY = '';
            }

            const htmlComputed = window.getComputedStyle(html);
            if (htmlComputed.overflow === 'hidden' || htmlComputed.overflowY === 'hidden') {
              html.style.setProperty('overflow', 'auto', 'important');
              html.style.setProperty('overflow-y', 'auto', 'important');
            }
          }

          ensureBodyPointerEvents();
        }
      } catch (err) {
        console.error('[Janitor] Error during cleanup sweep:', err);
      }
    }

    // Throttled & debounced scheduling using requestAnimationFrame for optimal 60fps performance
    let janitorScheduled = false;
    let lastJanitorRun = 0;

    function scheduleJanitorSweep() {
      if (janitorScheduled) return;
      janitorScheduled = true;

      requestAnimationFrame(() => {
        const now = Date.now();
        const waitMs = Math.max(0, 120 - (now - lastJanitorRun));
        setTimeout(() => {
          janitorScheduled = false;
          lastJanitorRun = Date.now();
          runOrphanOverlayAndScrollJanitor();
        }, waitMs);
      });
    }

    const AD_SCRIPT_DOMAINS = [
      'adxcontent', 'adxad', 'exoclick', 'realsrv', 'magsrv', 'trafficjunky',
      'juicyads', 'adsterra', 'clickadu', 'monetag', 'propellerads', 'popcash',
      'popads', 'doubleclick', 'googleadservices', 'adservice.google', 'clktag',
      'onclickads', 'onclickalgo', 'pu.js', 'wpadmngr', 'wpshsdk', 'visariomedia',
      'zlinkm', 'adtrue', 'criteo', 'adnxs', 'mgid', 'taboola', 'outbrain', 'eclick.vn', 'novanet.vn'
    ];

    let lastResourceScanTime = 0;
    function scanAndReportBlockedAdResources() {
      if (!currentEnabledState) return;
      const now = Date.now();
      if (now - lastResourceScanTime < 1500) return; // Prevent high CPU usage: max once per 1.5s
      lastResourceScanTime = now;
      try {
        // 1. Scan script tags pointing to blocked ad networks
        const scripts = document.scripts || document.querySelectorAll('script[src]');
        for (let i = 0; i < scripts.length; i++) {
          const s = scripts[i];
          const src = (s.src || '').toLowerCase();
          if (!src) continue;
          if (s.hasAttribute('data-ws-reported')) continue;
          if (AD_SCRIPT_DOMAINS.some(d => src.includes(d))) {
            s.setAttribute('data-ws-reported', '1');
            reportAdBlocked(src, 'Chặn tải mã nguồn mạng quảng cáo');
          }
        }

        // 2. Scan ad slots and containers matching ad patterns
        const adContainers = document.querySelectorAll(
          '#vl-top-adx, #vl-underplayer-adx, #adx, #vl-native-adx, [id*="vl-"][id*="-adx"], ' +
          'ins.adsbygoogle, ins[data-zoneid], [id*="clb-spot"], [class*="clb-spot"], ' +
          '[id*="atContainer"], [class*="atContainer"], [class*="catfish-ad"], [class*="floating-ad"], ' +
          '[id*="adFloat"], [id*="floatAd"], .adsbox, .ad-banner, .ad-slot, .ads-slot'
        );
        for (let i = 0; i < adContainers.length; i++) {
          const el = adContainers[i];
          if (isExtensionElement(el)) continue;
          if (isInsideVideoPlayer(el)) continue;
          if (el.hasAttribute('data-ws-reported')) continue;
          el.setAttribute('data-ws-reported', '1');
          el.style.setProperty('display', 'none', 'important');
          const safeId = getSafeId(el);
          const identifier = safeId ? `#${safeId}` : (el.className ? `.${el.className.split(' ')[0]}` : 'ad-container');
          reportAdBlocked(identifier, 'Chặn khung chứa quảng cáo');
        }
      } catch (e) {}
    }

    // Specialized cleaner for in-player ad iframes, overlays, and is-ad-visible class
    function cleanInPlayerAdsAndOverlays() {
      if (!currentEnabledState || isCurrentPageWhitelisted()) return;
      try {
        // 1. Remove is-ad-visible class from player containers to reveal native controls
        document.querySelectorAll('.kt-player.is-ad-visible, [class*="player"].is-ad-visible').forEach(pl => {
          pl.classList.remove('is-ad-visible');
        });

        // 2. Remove in-player ad iframes and fallback panes
        const inPlayerAdEls = document.querySelectorAll(
          '.fxPane, #fxStartPane, .fxFallback, ' +
          'iframe[src*="html.php"], iframe[src*="start_html"], iframe[src*="pause_html"], ' +
          '.kt-player iframe[src*="html.php"], .player-holder iframe[src*="html.php"], ' +
          'div:has(> iframe[src*="html.php"]), div:has(> .fxPane), ' +
          'div[data-cl-spot], div[data-cl-overlay], [data-clocid]'
        );
        inPlayerAdEls.forEach(el => {
          if (!el || !el.isConnected) return;
          try {
            el.style.setProperty('display', 'none', 'important');
            el.style.setProperty('pointer-events', 'none', 'important');
            el.remove();
          } catch(e) {}
        });

        // 3. Ensure player controls and video are unblocked
        document.querySelectorAll('.kt-player video, .kt-player .fp-ui, .kt-player .fp-play').forEach(el => {
          el.style.setProperty('pointer-events', 'auto', 'important');
        });
      } catch (e) {}
    }

    // Scans and removes all ads currently in the document
    function scanAndRemoveAds() {
      document.querySelectorAll('img[data-original], img[data-lazy-src], img.lazyload[data-src], picture > img.lazyload').forEach(hydrateLazyThumbnail);
      checkAndHideElement(document.body || document.documentElement);
      detectAndCleanAdOverlays();
      cleanInPlayerAdsAndOverlays();
      scanAndReportBlockedAdResources();
      scheduleJanitorSweep();
    }

    // Set up batched MutationObserver using requestAnimationFrame + debounce to keep video playback smooth (no frame drops)
    const pendingNodes = new Set();
    let batchScheduled = false;

    function processPendingNodes() {
      batchScheduled = false;
      // Zero overhead during fullscreen movie playback
      if (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement) {
        pendingNodes.clear();
        return;
      }
      if (pendingNodes.size === 0) return;
      const nodes = Array.from(pendingNodes);
      pendingNodes.clear();
      for (let i = 0; i < nodes.length; i++) {
        if (nodes[i].isConnected) {
          if (nodes[i].tagName === 'IMG') {
            hydrateLazyThumbnail(nodes[i]);
          } else if (nodes[i].querySelectorAll) {
            nodes[i].querySelectorAll('img[data-original], img[data-lazy-src], img.lazyload[data-src], picture > img.lazyload').forEach(hydrateLazyThumbnail);
          }
          checkAndHideElement(nodes[i]);
        }
      }
      detectAndCleanAdOverlays();
      cleanInPlayerAdsAndOverlays();
      scheduleJanitorSweep();
    }

    function queueNodeCheck(node) {
      if (!node || node.nodeType !== 1) return;
      if (isExtensionElement(node)) return;
      if (isInsideVideoPlayer(node) || isVideoPlayerOrControls(node)) return;
      pendingNodes.add(node);
      if (!batchScheduled) {
        batchScheduled = true;
        // Standard 4: requestAnimationFrame + debounce (~80ms) for high mobile performance
        requestAnimationFrame(() => {
          setTimeout(processPendingNodes, 80);
        });
      }
    }

    if (!isYtDomain) {
      try {
        const observer = new MutationObserver((mutations) => {
          const isEnabled = currentEnabledState;
          if (!isEnabled || isCurrentPageWhitelisted()) return;

          // Skip dynamic ad checks on YouTube to prevent hiding core UI elements
          if (window.location.hostname.includes('youtube.com')) return;

          for (let i = 0; i < mutations.length; i++) {
            const mutation = mutations[i];
            if (isInsideVideoPlayer(mutation.target)) continue;
            const added = mutation.addedNodes;
            for (let j = 0; j < added.length; j++) {
              const node = added[j];
              if (node.nodeType === 1 && !isInsideVideoPlayer(node)) {
                queueNodeCheck(node);
              }
            }
          }
        });

        // Observe early document parsing
        observer.observe(document.documentElement, {
          childList: true,
          subtree: true
        });
      } catch (e) {
        console.error('[Anti Pop-Under] MutationObserver setup failed:', e);
      }
    }

    // Event-driven initial and load sweeps (no periodic setInterval)
    window.addEventListener('DOMContentLoaded', () => {
      if (isEmbeddedPlayerFrame || window.location.hostname.includes('youtube.com')) return;
      scanAndRemoveAds();
      scheduleJanitorSweep();
    });

    if (document.readyState === 'interactive' || document.readyState === 'complete') {
      if (!isEmbeddedPlayerFrame && !window.location.hostname.includes('youtube.com')) {
        scanAndRemoveAds();
        scheduleJanitorSweep();
      }
    }
    window.addEventListener('load', () => {
      if (isEmbeddedPlayerFrame || window.location.hostname.includes('youtube.com')) return;
      scanAndRemoveAds();
      scheduleJanitorSweep();
      setTimeout(scheduleJanitorSweep, 1500);
      setTimeout(scheduleJanitorSweep, 3000);
    });

    // --- BODY POINTER-EVENTS & SCROLL GUARDIAN ---
    function ensureBodyPointerEvents() {
      if (!currentEnabledState || isCurrentPageWhitelisted()) return;
      try {
        if (document.body) {
          if (document.body.style.pointerEvents === 'none') {
            document.body.style.setProperty('pointer-events', 'auto', 'important');
          }
          if (document.body.style.overflow === 'hidden' && !hasValidInteractiveModal()) {
            document.body.style.overflow = '';
            document.body.classList.remove('modal-open', 'no-scroll', 'overflow-hidden');
          }
        }
        if (document.documentElement) {
          if (document.documentElement.style.pointerEvents === 'none') {
            document.documentElement.style.setProperty('pointer-events', 'auto', 'important');
          }
          if (document.documentElement.style.overflow === 'hidden' && !hasValidInteractiveModal()) {
            document.documentElement.style.overflow = '';
          }
        }
      } catch (e) {}
    }

    // Javmost Video Player Click Forwarder (Isolated World backup)
    if (window.location.hostname.includes('javmost')) {
      document.addEventListener('click', (e) => {
        const sp = e.target && e.target.closest ? e.target.closest('#show_player') : null;
        if (sp && !sp.querySelector('iframe')) {
          const btn = sp.querySelector('button[onclick*="init_start_select"]');
          if (btn) {
            if (typeof btn.onclick === 'function') {
              try { btn.onclick(); } catch (err) {}
            } else {
              try { btn.click(); } catch (err) {}
            }
          }
        }
      }, false);
    }

    // --- GLOBAL CLICK INTERCEPTOR (NON-INVASIVE EVENT PASS-THROUGH) ---
    const IN_PLAYER_AD_OVERLAY_SEL = '#nuevoa, #anuevo, #aclose, .vast_clickthrough_layer, .nva-center, .nva-midroll, .fluid_vpaid_slot, #pop, #pop1, #pop2, .div_pop, .movv-ad, [class*="bn-container"], .fxPane, #fxStartPane, .fxFallback, [data-cl-spot], [data-cl-overlay], [data-clocid]';
    const PROTECTED_PLAYER_CONTROL_SEL = 'video, audio, button, input, .play-overlay, #mainvideo, .plyr__controls, .plyr__control, .jw-controls, .jw-controlbar, .jw-icon, .vjs-control-bar, .art-controls, .dplayer-controller, .fluid_controls_container';

    function isClickjackStyleOverlay(el, allowGenericTopLevel) {
      if (!el || el.nodeType !== 1 || !el.style) return false;
      if (el.closest && el.closest(PROTECTED_PLAYER_CONTROL_SEL)) return false;
      const css = (el.style.cssText || '').toLowerCase();
      const compactCss = css.replace(/\s+/g, '');
      const hasHighZ = compactCss.includes('99999999') || compactCss.includes('2147483647') || compactCss.includes('z-index:300000');
      const isTransparent = compactCss.includes('transparent') || compactCss.includes('opacity:0.01') || /opacity:0(?:\.0+)?(?:;|$)/.test(compactCss);
      if (hasHighZ && (isTransparent || compactCss.includes('z-index:300000')) && !(el.innerText && el.innerText.trim())) {
        if (!el.querySelector || !el.querySelector('video, button, input')) return true;
      }
      if (allowGenericTopLevel) {
        return parseInt(el.style.zIndex, 10) >= 9999 && (compactCss.includes('fixed') || compactCss.includes('absolute')) && isTransparent;
      }
      return false;
    }

    function resumePlayerAndFallbackTap(clientX, clientY, removedEl) {
      try {
        const vid = document.querySelector('video');
        if (vid && vid.paused) {
          const p = vid.play();
          if (p && p.catch) p.catch(() => {});
        }
        if (typeof clientX === 'number' && typeof clientY === 'number' && document.elementFromPoint) {
          const underlying = document.elementFromPoint(clientX, clientY);
          if (underlying && underlying !== removedEl && typeof underlying.click === 'function') {
            underlying.click();
          }
        }
      } catch (err) {}
    }

    function interceptFrameAdOverlayAndAnchor(e, target, clientX, clientY, isTouch) {
      // 0. Explicitly remove in-player ad overlays & transparent clickjack layers (even inside embedded player iframes)
      const adOverlay = (target.closest && target.closest(IN_PLAYER_AD_OVERLAY_SEL)) || (isClickjackStyleOverlay(target, false) ? target : null);
      if (adOverlay) {
        e.preventDefault();
        e.stopPropagation();
        try {
          adOverlay.style.pointerEvents = 'none';
          adOverlay.style.display = 'none';
          adOverlay.remove();
        } catch (err) {}
        console.log(`[Anti Pop-Under] Intercepted and removed in-player ad overlay on ${isTouch ? 'touch' : 'click'}:`, adOverlay);
        resumePlayerAndFallbackTap(clientX, clientY, adOverlay);
        return true;
      }

      // 1. Phân tích thẻ liên kết <a> trước tiên để ngăn chặn Link Hijacking & cờ bạc trá hình:
      const anchor = (target.tagName === 'A') ? target : (target.closest ? target.closest('a') : null);
      if (anchor) {
        const href = anchor.href || anchor.getAttribute('href') || '';
        if (href && !href.startsWith('javascript:') && !href.startsWith('#')) {
          if (anchor.dataset && anchor.dataset.wsOrigHref && anchor.dataset.wsOrigHref !== anchor.getAttribute('href')) {
            e.preventDefault();
            e.stopPropagation();
            const safeHref = anchor.dataset.wsOrigHref;
            anchor.setAttribute('href', safeHref);
            anchor.href = safeHref;
            console.log('[Anti Pop-Under] Reverted hijacked link and navigating safely to:', safeHref);
            window.location.href = safeHref;
            return true;
          }

          const isMobileAppIntent = typeof href === 'string' && /^(?:intent|market|itms-apps?|snssdk\d*|tiktok|lazada|shopee|vnd\.youtube|alipay|weixin):\/\//i.test(href.trim());
          if (isMobileAppIntent) {
            e.preventDefault();
            e.stopPropagation();
            reportAdBlocked(href, 'Chặn link mở ứng dụng quảng cáo');
            return true;
          }

          try {
            const targetUrl = new URL(href, window.location.href);
            const curHost = window.location.hostname.replace(/^www\./i, '');
            const targetHost = targetUrl.hostname.replace(/^www\./i, '');
            const isExternal = targetHost !== curHost && !curHost.endsWith('.' + targetHost) && !targetHost.endsWith('.' + curHost);
            if (isExternal) {
              const safeDomains = ['facebook.com', 'google.com', 'youtube.com', 'twitter.com', 'x.com', 't.me', 'zalo.me'];
              const matchesGamblingHost = targetHost && /\d{2,}/.test(targetHost) && (targetHost.includes('88') || targetHost.includes('99') || targetHost.includes('789') || /club|bet/i.test(targetHost));
              const isExplicitAd = !safeDomains.some(d => targetHost.includes(d)) &&
                (gamblingRegex.test(href) || adUrlRegex.test(href) || matchesGamblingHost || href.includes('bit.ly') || href.includes('shortlink') || href.includes('linkroyal') || (href.includes('ab=') && href.includes('rl=')));
              const isIframeBlankOverlay = (window.self !== window.top) && (anchor.getAttribute('target') === '_blank' || isClickjackStyleOverlay(anchor, true));
              if (isExplicitAd || isIframeBlankOverlay) {
                e.preventDefault();
                e.stopPropagation();
                if (window.self !== window.top && !(anchor.innerText && anchor.innerText.trim())) {
                  try { anchor.style.pointerEvents = 'none'; anchor.remove(); } catch (err) {}
                  resumePlayerAndFallbackTap(clientX, clientY, anchor);
                }
                reportAdBlocked(href, 'Chặn click chuyển hướng quảng cáo');
                return true;
              }
            }
          } catch (err) {}
        }
      }
      return false;
    }

    document.addEventListener('click', function(e) {
      if (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement) {
        // In fullscreen: allow all player controls and play/pause immediately,
        // but STILL block external ad links and clickjack overlays so user never suffers popunder redirects!
        let hasAdAnchor = false;
        let c = e.target;
        while (c && c !== document.body && c !== document.documentElement) {
          if (c.tagName === 'A' && c.href && !c.href.startsWith('#') && !c.href.startsWith('javascript:')) {
            hasAdAnchor = true;
            break;
          }
          c = c.parentElement;
        }
        if (!hasAdAnchor && !isClickjackStyleOverlay(e.target, true)) return;
      }
      if (isTargetPickerActive) return; // Do not intercept clicks when Target Picker is active
      if (!e.isTrusted) return; // Standard 2: Ignore untrusted/synthetic clicks
      if (!currentEnabledState || isCurrentPageWhitelisted()) return;

      try {
        const target = e.target;
        if (!target || target.nodeType !== 1) return;

        if (interceptFrameAdOverlayAndAnchor(e, target, e.clientX, e.clientY, false)) return;

        // Inside embedded player iframes: after clearing ad overlays/anchors above, allow 100% native player controls
        if (window.self !== window.top) return;

        // NGUYÊN TẮC BẤT KHẢ XÂM PHẠM: Video player click pass-through
        if (isInsideVideoPlayer(target) || isVideoPlayerOrControls(target) || isMovieBannerOrPoster(target)) {
          return;
        }

        let pCheck = target;
        while (pCheck && pCheck !== document.body && pCheck !== document.documentElement) {
          if (isInsideVideoPlayer(pCheck) || isVideoPlayerOrControls(pCheck) || isMovieBannerOrPoster(pCheck)) {
            return;
          }
          pCheck = pCheck.parentElement;
        }

        // Neutralize full-screen transparent clickjack overlays (pu.js / pop-under floaters)
        if (isClickjackStyleOverlay(target, true)) {
          e.preventDefault();
          e.stopPropagation();
          target.style.pointerEvents = 'none';
          target.remove();
          console.log('[Anti Pop-Under] Intercepted and removed clickjack overlay:', target);
          resumePlayerAndFallbackTap(e.clientX, e.clientY, target);
          return;
        }
      } catch (err) {}
    }, false); // ALWAYS use bubbling phase (capture: false) so player receives events natively first

    // --- MOBILE TOUCH OVERLAY & HIJACK INTERCEPTOR ---
    let contentTouchStartX = 0;
    let contentTouchStartY = 0;
    let isContentTouchScrolling = false;

    // Ghi nhớ href gốc của thẻ <a> ngay khi vừa chạm ngón tay vào màn hình (chặn đứng thủ đoạn tráo link)
    document.addEventListener('touchstart', function(e) {
      if (e.target) {
        const a = e.target.closest ? e.target.closest('a[href]') : null;
        if (a) {
          const h = a.getAttribute('href');
          if (h && !h.startsWith('javascript:') && !h.startsWith('#')) {
            a.dataset.wsOrigHref = h;
          }
        }
      }
      if (e.touches && e.touches[0]) {
        contentTouchStartX = e.touches[0].clientX;
        contentTouchStartY = e.touches[0].clientY;
        isContentTouchScrolling = false;
      }
    }, { passive: true, capture: true });

    document.addEventListener('touchmove', function(e) {
      if (e.touches && e.touches[0]) {
        const dx = Math.abs(e.touches[0].clientX - contentTouchStartX);
        const dy = Math.abs(e.touches[0].clientY - contentTouchStartY);
        if (dx > 12 || dy > 12) {
          isContentTouchScrolling = true;
        }
      }
    }, { passive: true, capture: true });

    document.addEventListener('touchend', function(e) {
      if (isContentTouchScrolling) return;
      if (document.fullscreenElement || document.webkitFullscreenElement || document.mozFullScreenElement || document.msFullscreenElement) return;
      if (isTargetPickerActive) return;
      if (!e.isTrusted) return;
      if (!currentEnabledState || isCurrentPageWhitelisted()) return;

      try {
        const target = e.target;
        if (!target || target.nodeType !== 1) return;
        const touch = e.changedTouches && e.changedTouches[0];
        const cx = touch ? touch.clientX : undefined;
        const cy = touch ? touch.clientY : undefined;

        if (interceptFrameAdOverlayAndAnchor(e, target, cx, cy, true)) return;

        if (window.self !== window.top) return;

        // Video player pass-through sau khi loại trừ link quảng cáo
        if (isInsideVideoPlayer(target) || isVideoPlayerOrControls(target) || isMovieBannerOrPoster(target)) {
          return;
        }

        let pCheck = target;
        while (pCheck && pCheck !== document.body && pCheck !== document.documentElement) {
          if (isInsideVideoPlayer(pCheck) || isVideoPlayerOrControls(pCheck) || isMovieBannerOrPoster(pCheck)) {
            return;
          }
          pCheck = pCheck.parentElement;
        }

        // Neutralize clickjack overlays on mobile touch
        if (isClickjackStyleOverlay(target, true)) {
          e.preventDefault();
          e.stopPropagation();
          target.style.pointerEvents = 'none';
          target.remove();
          console.log('[Anti Pop-Under] Intercepted and removed clickjack overlay on mobile touchend:', target);
          resumePlayerAndFallbackTap(cx, cy, target);
          return;
        }
      } catch (err) {}
    }, false);

    // Vô hiệu hóa cổng kích hoạt Popunder của xnhau.soy (class xn-hta trên <html>)
    if (!isYtDomain) try {
      if (document.documentElement && document.documentElement.classList.contains('xn-hta')) {
        document.documentElement.classList.remove('xn-hta');
      }
      const xnGateObs = new MutationObserver(() => {
        if (document.documentElement && document.documentElement.classList.contains('xn-hta')) {
          document.documentElement.classList.remove('xn-hta');
        }
      });
      if (document.documentElement) {
        xnGateObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      }
    } catch(e) {}

    // --- MANUAL ELEMENT BLOCKER & TARGET MODE (Element Picker) ---
    let lastRightClickedElement = null;
    let lastMouseX = 0;
    let lastMouseY = 0;
    let currentHoveredTarget = null;
    let pickerCleanup = null;

    // Track mouse coordinates & right-click target aggressively before page scripts can intercept
    window.addEventListener('mousemove', (e) => {
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }, { capture: true, passive: true });

    window.addEventListener('mousedown', (e) => {
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      if (e.button === 2) {
        lastRightClickedElement = e.target;
      }
    }, { capture: true, passive: true });

    window.addEventListener('contextmenu', (e) => {
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      lastRightClickedElement = e.target;
    }, { capture: true });

    function escapeHTML(str) {
      if (str === null || str === undefined) return '';
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    // Show floating toast notification on web page
    function showToast(message, isSuccess = true) {
      const mount = document.body || document.documentElement;
      if (!mount) return;
      let toast = document.getElementById('adblock-max-toast');
      if (!toast) {
        toast = document.createElement('div');
        toast.id = 'adblock-max-toast';
        toast.style.cssText = `
          position: fixed !important;
          bottom: 30px !important;
          left: 50% !important;
          transform: translateX(-50%) translateY(20px) !important;
          background: rgba(15, 23, 42, 0.96) !important;
          color: #ffffff !important;
          border: 1px solid ${isSuccess ? 'rgba(16, 185, 129, 0.6)' : 'rgba(244, 63, 94, 0.6)'} !important;
          border-radius: 10px !important;
          padding: 10px 18px !important;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
          font-size: 13px !important;
          font-weight: 600 !important;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.7) !important;
          z-index: 2147483647 !important;
          opacity: 0 !important;
          transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1) !important;
          display: flex !important;
          align-items: center !important;
          gap: 8px !important;
          pointer-events: none !important;
          visibility: visible !important;
        `;
        mount.appendChild(toast);
      }
      toast.innerHTML = `<span style="font-size: 16px;">${isSuccess ? '✅' : 'ℹ️'}</span> <span class="abm-toast-text"></span>`;
      const textSpan = toast.querySelector('.abm-toast-text');
      if (textSpan) textSpan.textContent = message;
      requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(-50%) translateY(0)';
      });
      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateX(-50%) translateY(20px)';
      }, 3500);
    }

    // Helper to get clean human-readable class name
    function getCleanClassName(el) {
      if (!el || !el.classList || el.classList.length === 0) return null;
      const cleanClasses = Array.from(el.classList).filter(c => {
        if (typeof c !== 'string') return false;
        if (c.length < 3 || c.length > 28) return false;
        if (/\d{4,}/.test(c)) return false; // long random digits
        if (/^[a-f0-9]{8,}$/i.test(c)) return false; // hex hash
        return true;
      });
      return cleanClasses.length > 0 ? cleanClasses[0] : null;
    }

    // Generate concise, clean, and robust CSS selector
    function isSafeManualSelector(sel, targetEl) {
      if (!sel || typeof sel !== 'string') return false;
      try {
        const matches = document.querySelectorAll(sel);
        if (!matches || matches.length === 0 || matches.length > 5) return false;
        const PROTECTED_LANDMARK = 'header, nav, main, form, [role="banner"], [role="navigation"], [role="search"], .header, #header, .navbar, #navbar';
        const PROTECTED_DESCENDANT = 'header, nav, form, input[type="search"], input[name="q"], input[name="wd"], [role="search"], video, .kt-player, #player, .video-player, .fp-player, .jwplayer, .plyr, .video-js, #show_player, img[class*="logo" i], img[src*="logo" i], img[alt*="logo" i], a[class*="logo" i]';
        for (let i = 0; i < matches.length; i++) {
          const m = matches[i];
          if (m !== targetEl && m.contains(targetEl)) return false;
          if (m.matches && m.matches(PROTECTED_LANDMARK)) return false;
          if (m.closest && m.closest(PROTECTED_LANDMARK)) return false;
          if (m.querySelector && m.querySelector(PROTECTED_DESCENDANT)) return false;
          if (m.matches && m.matches('img[class*="logo" i], img[src*="logo" i], img[alt*="logo" i], a[class*="logo" i]')) return false;
          if (isLegitimateMainMediaPlayer(m)) return false;
        }
        return true;
      } catch (e) {
        return false;
      }
    }

    function getRobustSelector(el) {
      if (!el || el === document.body || el === document.documentElement) return null;
      
      const tag = el.tagName ? el.tagName.toLowerCase() : '';
      // Safeguard: Never generate selector for legitimate core media playback elements
      if (isLegitimateMainMediaPlayer(el)) return null;
      if ((tag === 'video' || tag === 'audio') && isLegitimateMainMediaPlayer(el)) return null;

      // 1. Dynamic / Randomized ID detection (e.g. #__clb-spot_1981952_gzy_1, #atContainer-123456_xyz)
      const elId = getSafeId(el);
      if (elId) {
        const idLower = elId.toLowerCase();
        // Specifically detect Clickadu / Adsterra / AdSpot dynamic IDs with randomized suffixes
        if (idLower.includes('clb-spot') || idLower.startsWith('__clb')) {
          return '[id*="clb-spot"], [id^="__clb"]';
        }
        if (idLower.startsWith('atcontainer') || idLower.includes('atcontainer')) {
          return '[id*="atContainer"], [id*="at-container"]';
        }

        // Generic detection of randomized suffix (e.g. prefix_12345_abc_1 or prefix-1234_xyz)
        const randomSuffixMatch = elId.match(/^([a-zA-Z0-9_\-]+?)[_-](?:[a-zA-Z0-9]{3,8}_\d+|[a-zA-Z0-9]{6,12})$/);
        if (randomSuffixMatch && randomSuffixMatch[1] && randomSuffixMatch[1].length >= 4) {
          const cand = `[id^="${CSS.escape(randomSuffixMatch[1])}"]`;
          if (isSafeManualSelector(cand, el)) return cand;
        }

        // Clean readable static ID
        if (!/^\d/.test(elId) && elId.length < 35 && !/[0-9a-f]{8,}/i.test(elId)) {
          const cand = '#' + CSS.escape(elId);
          if (isSafeManualSelector(cand, el)) return cand;
        }
      }

      // 2. Specific or ad-related data attributes
      const dataAdAttrs = [
        'data-ad', 'data-ad-id', 'data-ad-slot', 'data-ad-client', 'data-adunit',
        'data-adunit-id', 'data-zone', 'data-zoneid', 'data-placement', 'data-placement-id',
        'data-banner', 'data-dfp-id', 'data-google-query-id', 'data-native', 'data-widget-id',
        'data-id', 'data-slot'
      ];
      for (const attr of dataAdAttrs) {
        const val = el.getAttribute(attr);
        if (val !== null) {
          const cand = (val.length > 0 && val.length < 35)
            ? `${tag}[${attr}="${CSS.escape(val)}"]`
            : `${tag}[${attr}]`;
          if (isSafeManualSelector(cand, el)) return cand;
        }
      }

      // Check ad-related aria-label
      const ariaLabel = el.getAttribute('aria-label');
      if (ariaLabel && /(quảng\s*cáo|advertisement|sponsored|promoted)/i.test(ariaLabel)) {
        const cand = `${tag}[aria-label*="${CSS.escape(ariaLabel.slice(0, 30))}"]`;
        if (isSafeManualSelector(cand, el)) return cand;
      }

      // 3. Container containing a direct-child ad iframe or iframe itself with recognized source
      const ifr = tag === 'iframe' ? el : (el.querySelector ? el.querySelector(':scope > iframe, :scope > a > iframe') : null);
      if (ifr) {
        const ifrSrc = (ifr.getAttribute('src') || ifr.getAttribute('data-src') || '').toLowerCase();
        // SAFEGUARD: Never target iframe if it might be an embedded video player!
        const isEmbedPlayer = /player|embed|stream|video|m3u8|mp4|media|play|hydrax|dood|streamtape|ok\.ru/i.test(ifrSrc);
        if (!isEmbedPlayer && ifrSrc && !ifrSrc.startsWith('data:') && !ifrSrc.startsWith('blob:')) {
          try {
            const urlHost = new URL(ifrSrc, window.location.href).hostname;
            if (urlHost && urlHost.includes('.')) {
              const cand = tag === 'iframe'
                ? `iframe[src*="${CSS.escape(urlHost)}"]`
                : `${tag}:has(> iframe[src*="${CSS.escape(urlHost)}"])`;
              if (isSafeManualSelector(cand, el)) return cand;
            }
          } catch(e) {}
        }
      }

      // 3.5. Container containing direct-child ad elements: <ins>, explicit ad links, or sponsor badges
      if (el.querySelector) {
        if (el.querySelector(':scope > ins.adsbygoogle, :scope > ins[data-zoneid], :scope > ins[data-ad-client], :scope > ins')) {
          const cand = `${tag}:has(> ins)`;
          if (isSafeManualSelector(cand, el)) return cand;
        }
        // ONLY match explicit ad network direct-child links - NEVER descendant links (avoids hiding header/logo/search wrappers)
        const adLink = el.querySelector(':scope > a[href*="doubleclick"], :scope > a[href*="adsterra"], :scope > a[href*="exoclick"], :scope > a[href*="cpm"], :scope > a[href*="popads"], :scope > a[href*="onclick"], :scope > a[href*="monetag"]');
        if (adLink && adLink.href) {
          try {
            const extHost = new URL(adLink.href, window.location.href).hostname;
            if (extHost && extHost !== window.location.hostname) {
              const cand = `${tag}:has(> a[href*="${CSS.escape(extHost)}"])`;
              if (isSafeManualSelector(cand, el)) return cand;
            }
          } catch(e) {}
        }
        if (el.querySelector(':scope > [aria-label*="quảng cáo" i], :scope > [aria-label*="sponsored" i], :scope > [class*="badge-ad" i], :scope > [class*="sponsor" i]')) {
          const cand = `${tag}:has(> [aria-label*="sponsored" i], > [aria-label*="quảng cáo" i], > [class*="badge-ad" i], > [class*="sponsor" i])`;
          if (isSafeManualSelector(cand, el)) return cand;
        }

        // 3.6. Container directly wrapping an ad image (child or direct-child anchor > img)
        const innerImg = el.querySelector(':scope > img[src], :scope > a > img[src]');
        if (innerImg) {
          const imgSrc = (innerImg.getAttribute('src') || innerImg.getAttribute('data-src') || '').trim();
          const imgPrefix = innerImg.parentElement === el ? '> img' : '> a > img';
          if (imgSrc && !imgSrc.startsWith('data:') && !imgSrc.startsWith('blob:') && imgSrc.length > 5) {
            try {
              const imgUrl = new URL(imgSrc, window.location.href);
              if (imgUrl.hostname && imgUrl.hostname !== window.location.hostname) {
                const cand = `${tag}:has(${imgPrefix}[src*="${CSS.escape(imgUrl.hostname)}"])`;
                if (isSafeManualSelector(cand, el)) return cand;
              }
              const cleanUrl = imgSrc.split('?')[0].split('#')[0];
              const filename = cleanUrl.split('/').filter(Boolean).pop();
              if (filename && filename.length > 4 && filename.length < 32 && !/^[0-9]+$/.test(filename)) {
                const cand = `${tag}:has(${imgPrefix}[src*="${CSS.escape(filename)}"])`;
                if (isSafeManualSelector(cand, el)) return cand;
              }
            } catch(e) {}
          }
        }

        // 3.7. Container directly wrapping an external link (affiliate, gambling, external ad)
        const innerLink = el.querySelector(':scope > a[href]');
        if (innerLink && innerLink.href) {
          try {
            const linkUrl = new URL(innerLink.href, window.location.href);
            if (linkUrl.hostname && linkUrl.hostname !== window.location.hostname && !linkUrl.protocol.startsWith('javascript')) {
              const cand = `${tag}:has(> a[href*="${CSS.escape(linkUrl.hostname)}"])`;
              if (isSafeManualSelector(cand, el)) return cand;
            }
          } catch(e) {}
        }
      }

      // 4. Image or iframe with concise src filename (strip long query string)
      const srcAttr = el.getAttribute('src');
      if (srcAttr && !srcAttr.startsWith('data:') && !srcAttr.startsWith('blob:') && srcAttr.length > 5) {
        try {
          const cleanUrl = srcAttr.split('?')[0].split('#')[0];
          const filename = cleanUrl.split('/').filter(Boolean).pop();
          if (filename && filename.length > 4 && filename.length < 32 && !/^[0-9]+$/.test(filename)) {
            const cand = `${tag}[src*="${CSS.escape(filename)}"]`;
            if (isSafeManualSelector(cand, el)) return cand;
          }
        } catch (e) {}
      }

      // 5. Anchor with concise href (strip long query parameters)
      if (tag === 'a') {
        const hrefAttr = el.getAttribute('href');
        if (hrefAttr && !hrefAttr.startsWith('javascript:') && !hrefAttr.startsWith('#') && hrefAttr.length > 4) {
          try {
            const cleanHref = hrefAttr.split('?')[0].split('#')[0];
            const part = cleanHref.split('/').filter(Boolean).pop();
            if (part && part.length > 3 && part.length < 28) {
              const cand = `a[href*="${CSS.escape(part)}"]`;
              if (isSafeManualSelector(cand, el)) return cand;
            }
          } catch (e) {}
        }
      }

      // 6. Clean class if unique or specific on page
      const cleanCls = getCleanClassName(el);
      if (cleanCls) {
        const candidate = `${tag}.${CSS.escape(cleanCls)}`;
        if (isSafeManualSelector(candidate, el)) {
          return candidate;
        }
      }

      // 6.5. Ad-related class patterns (e.g., ad-wrapper-12345, banner_box_abc)
      if (el.classList && el.classList.length > 0) {
        for (const cls of Array.from(el.classList)) {
          if (typeof cls === 'string') {
            const adMatch = cls.match(/^(ad|ads|banner|sponsor|popup|sticky-ad|floating-ad)[_-]/i);
            if (adMatch) {
              const prefixSel = `${tag}[class*="${CSS.escape(adMatch[0])}"]`;
              if (isSafeManualSelector(prefixSel, el)) {
                return prefixSel;
              }
            }
          }
        }
      }

      // 6.6. Floating / Sticky ad detection via computed styles or inline styles
      try {
        const compStyle = window.getComputedStyle(el);
        const styleAttr = el.getAttribute('style') || '';
        const isFixedOrAbs = (compStyle && (compStyle.position === 'fixed' || compStyle.position === 'absolute')) ||
                             styleAttr.includes('fixed') || styleAttr.includes('z-index');
        if (isFixedOrAbs && styleAttr.includes('fixed')) {
          const cand = el.parentElement === document.body ? `body > ${tag}[style*="fixed"]` : `${tag}[style*="fixed"]`;
          if (isSafeManualSelector(cand, el)) {
            return cand;
          }
        }
      } catch(e) {}

      // 7. Up to 2 levels hierarchy max (parent > child)
      if (el.parentElement && el.parentElement !== document.body && el.parentElement !== document.documentElement) {
        const parent = el.parentElement;
        let parentSel = '';
        const parentId = getSafeId(parent);
        if (parentId && !/^\d/.test(parentId) && parentId.length < 28) {
          parentSel = '#' + CSS.escape(parentId);
        } else {
          const parentCls = getCleanClassName(parent);
          if (parentCls) {
            parentSel = `${parent.tagName.toLowerCase()}.${CSS.escape(parentCls)}`;
          }
        }

        if (parentSel) {
          const selfSel = cleanCls ? `${tag}.${CSS.escape(cleanCls)}` : tag;
          const combined = `${parentSel} > ${selfSel}`;
          if (combined.length < 45 && isSafeManualSelector(combined, el)) {
            return combined;
          }
        }
      }

      // 8. Anchored multi-level nth-of-type path (anchored to #id or body, never a bare 1-level utility class)
      const segments = [];
      let cur = el;
      let steps = 0;
      while (cur && cur !== document.body && cur !== document.documentElement && steps < 6) {
        const curTag = cur.tagName ? cur.tagName.toLowerCase() : '';
        if (!curTag) break;
        const curId = getSafeId(cur);
        if (cur !== el && curId && !/^\d/.test(curId) && curId.length < 35 && !/[0-9a-f]{8,}/i.test(curId)) {
          segments.unshift('#' + CSS.escape(curId));
          break;
        }
        let sibling = cur.previousElementSibling;
        let nth = 1;
        while (sibling) {
          if (sibling.tagName === cur.tagName) nth++;
          sibling = sibling.previousElementSibling;
        }
        segments.unshift(`${curTag}:nth-of-type(${nth})`);
        if (cur.parentElement === document.body) {
          segments.unshift('body');
          break;
        }
        cur = cur.parentElement;
        steps++;
      }

      const anchored = segments.join(' > ');
      return isSafeManualSelector(anchored, el) ? anchored : null;
    }

    function isLegitimateMainMediaPlayer(el) {
      if (!el) return false;
      const tag = el.tagName ? el.tagName.toLowerCase() : '';
      if (tag !== 'video' && tag !== 'audio') return false;

      // 1. Kiểm tra nếu là banner quảng cáo: TUYỆT ĐỐI KHÔNG BẢO VỆ, CHO PHÉP CHẶN!
      const elClass = (typeof el.className === 'string') ? el.className.toLowerCase() : '';
      const elId = getSafeId(el).toLowerCase();
      const src = (el.src || el.currentSrc || '').toLowerCase();

      if (/(?:^|[\s_-])(?:ad|ads|qc|popup|catfish|banner|spot|sc88|bet|casino)(?:[\s_-]|$)/i.test(elClass) ||
          /(?:^|[\s_-])(?:ad|ads|qc|popup|catfish|banner|spot|sc88|bet)(?:[\s_-]|$)/i.test(elId) ||
          /sc88|acquirecarded|badlandlisp|syndication|exosrv|traffic|adservice/i.test(src)) {
        return false;
      }

      const adAncestor = el.closest && el.closest(
        '.spot, [class*="spot" i], [class*="banner" i], [id*="banner" i], ' +
        '[class*="catfish" i], [id*="catfish" i], [class*="floating" i], [id*="floating" i], ' +
        '[class*="popup" i], [data-zoneid], [data-clocid], a[href*="http"], a[target="_blank"]'
      );
      if (adAncestor) return false;

      // Video banner autoplay loop muted không controls
      const isVideoBanner = el.hasAttribute('autoplay') && el.hasAttribute('loop') && el.hasAttribute('muted') && !el.controls;
      const rect = el.getBoundingClientRect();
      if (isVideoBanner && (rect.height < 200 || (rect.width > 0 && rect.width / rect.height > 2.5))) {
        return false;
      }

      // 2. Chỉ bảo vệ nếu nằm trong khung player phim thực sự
      const isMainPlayerContainer = el.closest && el.closest(
        '.kt-player, #player, .video-player, .fp-player, .jwplayer, .dplayer, .artplayer, .video-js, ' +
        '#main-player, .media-player, [id*="vjs-"], [id*="jwplayer"]'
      );

      return !!isMainPlayerContainer || (el.controls && rect.width > 280 && rect.height > 180);
    }

    function blockElement(el) {
      if (!el) return;

      if (isLegitimateMainMediaPlayer(el)) {
        showToast('🛡️ Được bảo vệ: Đây là trình phát video/audio chính của trang!', false);
        return;
      }

      const selector = getRobustSelector(el);
      if (!selector) {
        showToast('⚠️ Không thể tạo bộ chọn CSS cho phần tử này!', false);
        return;
      }

      // 1. Immediately wipe content so media/iframes stop playing
      try { el.innerHTML = ''; } catch(e) {}

      // 2. Hide element aggressively
      el.setAttribute('style', 'display: none !important; visibility: hidden !important; opacity: 0 !important; pointer-events: none !important; width: 0 !important; height: 0 !important; max-width: 0 !important; max-height: 0 !important;');

      // 3. Anti-resurrection safeguard: prevent ad script MutationObserver from unhiding or repopulating el
      try {
        const origSetAttr = el.setAttribute;
        el.setAttribute = function(name, val) {
          if (name === 'style' || name === 'class') return;
          return origSetAttr.apply(this, arguments);
        };
      } catch(e) {}

      // 4. Remove element from DOM
      try { el.remove(); } catch(e) {}

      // 5. Restore scroll if the blocked element locked it
      try {
        if (document.body && document.body.style.overflow === 'hidden' && !hasValidInteractiveModal()) {
          document.body.style.overflow = '';
          document.body.classList.remove('modal-open', 'no-scroll', 'overflow-hidden');
        }
        if (document.documentElement && document.documentElement.style.overflow === 'hidden' && !hasValidInteractiveModal()) {
          document.documentElement.style.overflow = '';
        }
      } catch(e) {}
      
      // Save to storage
      const domain = window.location.hostname;
      if (!isContextValid()) return;
      chrome.storage.local.get(['manualFilters', 'customBlockedSelectors'], (res) => {
        let filters = (res && res.manualFilters) ? res.manualFilters : {};
        if (!filters[domain]) filters[domain] = [];
        if (!filters[domain].includes(selector)) {
          filters[domain].push(selector);
          chrome.storage.local.set({ manualFilters: filters }, () => {
            refreshManualFilters();
          });
          
          // Report
          reportAdBlocked('Phần tử chặn thủ công', 'Người dùng chặn qua Menu');
        }
      });
    }

    function startTargetPicker(initialElement, info) {
      // Ensure Target Picker UI only executes in the top window
      if (window.self !== window.top) {
        return;
      }

      // If already active, clean up previous instances first
      if (isTargetPickerActive) {
        stopTargetPicker();
      }
      isTargetPickerActive = true;

      const mount = document.body || document.documentElement;
      if (!mount) return;

      // Selection locking & hierarchy history
      let isLocked = false;
      let targetHistory = [];
      let historyIndex = 0;

      function ensurePickerOverlay() {
        const root = document.body || document.documentElement;
        if (!root) return null;
        if (!pickerOverlay || !pickerOverlay.isConnected || !root.contains(pickerOverlay)) {
          if (pickerOverlay && pickerOverlay.parentNode) {
            try { pickerOverlay.remove(); } catch(e) {}
          }
          pickerOverlay = document.createElement('div');
          pickerOverlay.id = 'adblock-max-target-overlay';
          pickerOverlay.setAttribute('data-ws-internal', 'true');
          pickerOverlay.style.cssText = `
            box-sizing: border-box !important;
            position: fixed !important;
            pointer-events: none !important;
            z-index: 2147483646 !important;
            border: 3px solid #f43f5e !important;
            background: rgba(244, 63, 94, 0.22) !important;
            box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.6), 0 0 22px rgba(244, 63, 94, 0.5) !important;
            border-radius: 4px !important;
            transition: none !important;
            visibility: visible !important;
            opacity: 1 !important;
            display: none !important;
          `;
          root.appendChild(pickerOverlay);
        }
        return pickerOverlay;
      }

      function ensurePickerBadge() {
        const root = document.body || document.documentElement;
        if (!root) return null;
        if (!pickerBadge || !pickerBadge.isConnected || !root.contains(pickerBadge)) {
          if (pickerBadge && pickerBadge.parentNode) {
            try { pickerBadge.remove(); } catch(e) {}
          }
          pickerBadge = document.createElement('div');
          pickerBadge.id = 'adblock-max-target-badge';
          pickerBadge.setAttribute('data-ws-internal', 'true');
          root.appendChild(pickerBadge);
        }
        return pickerBadge;
      }

      // Initial creation
      ensurePickerOverlay();
      ensurePickerBadge();

      // Inject dedicated target picker styles (Desktop + Mobile Responsive)
      let pickerStyle = document.getElementById('adblock-max-picker-style');
      if (!pickerStyle) {
        pickerStyle = document.createElement('style');
        pickerStyle.id = 'adblock-max-picker-style';
        pickerStyle.textContent = `
          /* Prevent iframes from swallowing mouse events so user can select iframe ads and wrappers */
          iframe:not([id^="adblock-max"]) {
            pointer-events: none !important;
          }

          #adblock-max-target-badge {
            position: fixed !important;
            bottom: 14px !important;
            left: 50% !important;
            transform: translateX(-50%) !important;
            z-index: 2147483647 !important;
            background: rgba(15, 23, 42, 0.95) !important;
            backdrop-filter: blur(12px) !important;
            -webkit-backdrop-filter: blur(12px) !important;
            border: 1px solid rgba(255, 255, 255, 0.22) !important;
            border-radius: 16px !important;
            box-shadow: 0 8px 30px rgba(0, 0, 0, 0.65), 0 0 16px rgba(99, 102, 241, 0.25) !important;
            padding: 6px 10px !important;
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 6px !important;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif !important;
            font-size: 11px !important;
            color: #f3f4f6 !important;
            user-select: none !important;
            box-sizing: border-box !important;
            max-width: calc(100vw - 16px) !important;
            width: max-content !important;
            pointer-events: auto !important;
          }

          #adblock-max-target-badge * {
            box-sizing: border-box !important;
          }

          .abm-badge-row {
            display: flex !important;
            align-items: center !important;
            gap: 5px !important;
            min-width: 0 !important;
          }

          .abm-selector-tag {
            background: rgba(255, 255, 255, 0.12) !important;
            color: #a5b4fc !important;
            padding: 2px 6px !important;
            border-radius: 4px !important;
            font-family: monospace !important;
            font-size: 10.5px !important;
            max-width: 140px !important;
            overflow: hidden !important;
            text-overflow: ellipsis !important;
            white-space: nowrap !important;
            display: inline-block !important;
            vertical-align: middle !important;
          }

          .abm-btn {
            background: rgba(255, 255, 255, 0.12) !important;
            border: 1px solid rgba(255, 255, 255, 0.2) !important;
            color: #e2e8f0 !important;
            padding: 4px 8px !important;
            border-radius: 12px !important;
            font-size: 10.5px !important;
            font-weight: 600 !important;
            cursor: pointer !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            white-space: nowrap !important;
            touch-action: manipulation !important;
            line-height: 1.2 !important;
          }

          .abm-btn:active {
            transform: scale(0.95) !important;
          }

          .abm-btn-reselect {
            background: rgba(255, 255, 255, 0.08) !important;
            border: 1px solid rgba(255, 255, 255, 0.15) !important;
            color: #cbd5e1 !important;
            font-weight: 500 !important;
          }

          .abm-btn-block {
            background: linear-gradient(135deg, #f43f5e, #e11d48) !important;
            border: none !important;
            color: #ffffff !important;
            font-weight: 700 !important;
            box-shadow: 0 2px 8px rgba(244, 63, 94, 0.4) !important;
            padding: 4px 12px !important;
          }

          .abm-btn-cancel {
            background: none !important;
            border: none !important;
            color: #94a3b8 !important;
            padding: 3px 6px !important;
            font-size: 11px !important;
          }

          /* Mobile Phone Optimization (<= 480px): 2 Neat Rows, No Overflow or Truncation of Buttons */
          @media (max-width: 480px) {
            #adblock-max-target-badge {
              flex-direction: column !important;
              bottom: 10px !important;
              padding: 6px 8px !important;
              gap: 5px !important;
              border-radius: 14px !important;
              width: calc(100vw - 16px) !important;
              max-width: 360px !important;
            }
            .abm-badge-row-header {
              width: 100% !important;
              justify-content: space-between !important;
            }
            .abm-badge-row-header .abm-selector-tag {
              max-width: calc(100vw - 80px) !important;
            }
            .abm-badge-row-actions {
              width: 100% !important;
              justify-content: space-between !important;
              gap: 4px !important;
            }
            .abm-badge-row-actions .abm-btn {
              flex: 1 1 auto !important;
              padding: 6px 4px !important;
              font-size: 11px !important;
              border-radius: 10px !important;
            }
            .abm-badge-row-actions .abm-btn-block {
              flex: 1.4 1 auto !important;
            }
            .abm-badge-row-actions .abm-btn-cancel {
              flex: 0 0 26px !important;
              padding: 6px 2px !important;
            }
          }
        `;
        mount.appendChild(pickerStyle);
      }

      // Ensure control badge is mounted
      ensurePickerBadge();

      // Add target cursor style
      let cursorStyle = document.getElementById('adblock-max-cursor-override');
      if (!cursorStyle) {
        cursorStyle = document.createElement('style');
        cursorStyle.id = 'adblock-max-cursor-override';
        cursorStyle.textContent = `
          * { cursor: crosshair !important; }
          #adblock-max-target-badge, #adblock-max-target-badge * { cursor: pointer !important; }
        `;
        mount.appendChild(cursorStyle);
      }

      // Focus page immediately so Esc key works without needing a prior click
      try {
        window.focus();
        if (document.body) document.body.focus();
        else if (document.documentElement) document.documentElement.focus();
      } catch (err) { }

      function renderInstructionBadge() {
        const badge = ensurePickerBadge();
        if (!badge) return;
        badge.innerHTML = `
          <div class="abm-badge-row abm-badge-row-header" style="justify-content: space-between; width: 100%;">
            <div style="display: flex; align-items: center; gap: 6px; min-width: 0;">
              <span style="font-size: 13px;">🎯</span>
              <span style="font-weight: 600; color: #cbd5e1; font-size: 11px; white-space: nowrap;">Di chuột hoặc bấm phần tử để chặn</span>
            </div>
            <button id="abm-cancel-btn" class="abm-btn abm-btn-cancel" style="background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.22); border-radius: 12px; color: #e2e8f0; padding: 3px 10px; font-size: 11px; font-weight: 600;">✕ Thoát (Esc)</button>
          </div>
        `;
        const cncBtn = document.getElementById('abm-cancel-btn');
        if (cncBtn) cncBtn.onclick = (e) => { e.stopPropagation(); stopTargetPicker(); };
      }

      function updateOverlay(el, forceUpdate = false) {
        if (!isTargetPickerActive) return;
        const overlay = ensurePickerOverlay();
        const badge = ensurePickerBadge();

        if (!el || el === document.body || el === document.documentElement || el === overlay || el === badge || (badge && badge.contains(el))) {
          if (overlay) overlay.style.setProperty('display', 'none', 'important');
          if (!isLocked) renderInstructionBadge();
          return;
        }

        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 && rect.height <= 0) {
          if (overlay) overlay.style.setProperty('display', 'none', 'important');
          return;
        }

        if (overlay) {
          overlay.style.setProperty('top', Math.max(0, rect.top) + 'px', 'important');
          overlay.style.setProperty('left', Math.max(0, rect.left) + 'px', 'important');
          overlay.style.setProperty('width', Math.max(16, rect.width) + 'px', 'important');
          overlay.style.setProperty('height', Math.max(16, rect.height) + 'px', 'important');
          overlay.style.setProperty('display', 'block', 'important');
          overlay.style.setProperty('visibility', 'visible', 'important');
          overlay.style.setProperty('opacity', '1', 'important');
          overlay.style.setProperty('pointer-events', 'none', 'important');
        }

        // Prevent redundant badge rebuilding if hovering the exact same element
        if (!forceUpdate && el === currentHoveredTarget) return;
        currentHoveredTarget = el;

        const selector = getRobustSelector(el);
        const selDisplay = selector ? (selector.length > 25 ? selector.substring(0, 25) + '...' : selector) : 'phần tử';

        if (!badge) return;

        // When NOT locked (hovering over element): Show element selector + instant Block button + Escape
        if (!isLocked) {
          badge.innerHTML = `
            <div class="abm-badge-row abm-badge-row-header">
              <span style="font-size: 13px;">🎯</span>
              <code class="abm-selector-tag" title="${escapeHTML(selector || '')}">${escapeHTML(selDisplay)}</code>
            </div>
            <div class="abm-badge-row abm-badge-row-actions">
              <button id="abm-lock-btn" class="abm-btn abm-btn-reselect" title="Bấm vào để khóa và tinh chỉnh phần tử này">🔒 Chọn</button>
              <button id="abm-block-btn" class="abm-btn abm-btn-block" title="Chặn và ẩn phần tử này ngay (Enter)">🚫 Chặn</button>
              <button id="abm-cancel-btn" class="abm-btn abm-btn-cancel" title="Thoát chế độ chọn (Esc)">✕ Thoát</button>
            </div>
          `;

          const lockBtn = document.getElementById('abm-lock-btn');
          if (lockBtn) {
            lockBtn.onclick = (e) => {
              e.stopPropagation();
              lockElement(el);
            };
          }

          const blkBtn = document.getElementById('abm-block-btn');
          if (blkBtn) {
            blkBtn.onclick = (e) => {
              e.stopPropagation();
              confirmAndBlockElement(el);
            };
          }

          const cncBtn = document.getElementById('abm-cancel-btn');
          if (cncBtn) {
            cncBtn.onclick = (e) => {
              e.stopPropagation();
              stopTargetPicker();
            };
          }
          return;
        }

        // When LOCKED (user has selected/locked element):
        const canShrink = historyIndex > 0;
        badge.innerHTML = `
          <div class="abm-badge-row abm-badge-row-header">
            <span style="font-size: 13px;">🎯</span>
            <code class="abm-selector-tag" title="${escapeHTML(selector || '')}">${escapeHTML(selDisplay)}</code>
          </div>
          <div class="abm-badge-row abm-badge-row-actions">
            <button id="abm-expand-btn" class="abm-btn" title="Mở rộng vùng chọn ra thẻ cha">🔼</button>
            ${canShrink ? `<button id="abm-shrink-btn" class="abm-btn" title="Thu nhỏ lại phần tử con">🔽</button>` : ''}
            <button id="abm-reselect-btn" class="abm-btn abm-btn-reselect" title="Đổi chọn phần tử khác">Đổi</button>
            <button id="abm-block-btn" class="abm-btn abm-btn-block" title="Xác nhận chặn phần tử này (Enter)">🚫 Chặn</button>
            <button id="abm-cancel-btn" class="abm-btn abm-btn-cancel" title="Thoát (Esc)">✕</button>
          </div>
        `;

        // Mở rộng vùng chọn 🔼
        const expBtn = document.getElementById('abm-expand-btn');
        if (expBtn) {
          expBtn.onclick = (e) => {
            e.stopPropagation();
            const current = targetHistory[historyIndex] || currentHoveredTarget;
            if (current && current.parentElement && current.parentElement !== document.body && current.parentElement !== document.documentElement) {
              const parent = current.parentElement;
              historyIndex++;
              targetHistory[historyIndex] = parent;
              targetHistory = targetHistory.slice(0, historyIndex + 1);
              isLocked = true;
              updateOverlay(parent, true);
            }
          };
        }

        // Thu nhỏ vùng chọn 🔽
        const shrinkBtn = document.getElementById('abm-shrink-btn');
        if (shrinkBtn) {
          shrinkBtn.onclick = (e) => {
            e.stopPropagation();
            if (historyIndex > 0) {
              historyIndex--;
              const prev = targetHistory[historyIndex];
              if (prev) {
                isLocked = true;
                updateOverlay(prev, true);
              }
            }
          };
        }

        // Chọn lại phần tử khác
        const reselBtn = document.getElementById('abm-reselect-btn');
        if (reselBtn) {
          reselBtn.onclick = (e) => {
            e.stopPropagation();
            isLocked = false;
            targetHistory = [];
            historyIndex = 0;
            const ov = ensurePickerOverlay();
            if (ov) ov.style.setProperty('display', 'none', 'important');
            renderInstructionBadge();
          };
        }

        // Chặn ngay
        const blkBtn = document.getElementById('abm-block-btn');
        if (blkBtn) {
          blkBtn.onclick = (e) => {
            e.stopPropagation();
            const toBlock = targetHistory[historyIndex] || currentHoveredTarget;
            if (toBlock) {
              confirmAndBlockElement(toBlock);
            }
          };
        }

        // Hủy
        const cncBtn = document.getElementById('abm-cancel-btn');
        if (cncBtn) {
          cncBtn.onclick = (e) => {
            e.stopPropagation();
            stopTargetPicker();
          };
        }
      }

      function onMouseMove(e) {
        if (!isTargetPickerActive || isLocked) return;
        let target = e.target;
        if (!target || target === pickerOverlay || (pickerBadge && pickerBadge.contains(target))) {
          if (pickerBadge && pickerBadge.contains(target)) return;
          if (pickerOverlay) pickerOverlay.style.setProperty('display', 'none', 'important');
          target = document.elementFromPoint(e.clientX, e.clientY);
        }
        if (target && target !== pickerOverlay && (!pickerBadge || !pickerBadge.contains(target))) {
          updateOverlay(target);
        }
      }

      function lockElement(target) {
        if (!target || target === pickerOverlay || target === pickerBadge || (pickerBadge && pickerBadge.contains(target))) return;
        if (target === document.body || target === document.documentElement) return;

        // Nếu người dùng chạm vào phần tử con của một banner quảng cáo nổi (.spot, fixed/sticky banner đáy, floating banner)
        // tự động chọn container cha của banner để người dùng chặn nguyên khối banner sạch sẽ!
        const bannerContainer = target.closest && target.closest(
          '.spot, [class*="spot" i], [class*="catfish" i], [class*="floating-ad" i], [id*="floating" i], ' +
          '[data-zoneid], [data-clocid], div[style*="position: fixed"][style*="bottom"], div[style*="position:fixed"][style*="bottom"], ' +
          'div[style*="position: fixed"][style*="top"], div[style*="position:fixed"][style*="top"]'
        );
        const effectiveTarget = bannerContainer || target;

        targetHistory = [effectiveTarget];
        historyIndex = 0;
        isLocked = true;
        currentHoveredTarget = effectiveTarget;
        updateOverlay(effectiveTarget, true);
      }

      function onClick(e) {
        if (!isTargetPickerActive) return;
        if (pickerBadge && (pickerBadge.contains(e.target) || e.target === pickerBadge)) return;
        
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();

        let target = e.target;
        if (!target || target === pickerOverlay || target === document.body || target === document.documentElement) {
          if (pickerOverlay) pickerOverlay.style.setProperty('display', 'none', 'important');
          target = document.elementFromPoint(e.clientX, e.clientY);
          if (pickerOverlay) pickerOverlay.style.setProperty('display', 'block', 'important');
        }

        if (target) {
          lockElement(target);
        }
      }

      function onTouchStartPicker(e) {
        if (!isTargetPickerActive) return;
        if (pickerBadge && (pickerBadge.contains(e.target) || e.target === pickerBadge)) return;
        if (e.touches && e.touches[0]) {
          const t = e.touches[0];
          let target = e.target;
          if (!target || target === pickerOverlay || target === document.body || target === document.documentElement) {
            if (pickerOverlay) pickerOverlay.style.setProperty('display', 'none', 'important');
            target = document.elementFromPoint(t.clientX, t.clientY);
            if (pickerOverlay) pickerOverlay.style.setProperty('display', 'block', 'important');
          }
          if (target) {
            e.preventDefault();
            e.stopPropagation();
            lockElement(target);
          }
        }
      }

      function onKeyDown(e) {
        if (!isTargetPickerActive) return;
        const key = e.key || '';
        const code = e.keyCode || e.which;
        if (key === 'Escape' || key === 'Esc' || code === 27) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          stopTargetPicker();
          return;
        }
        if (key === 'Enter' || code === 13) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          const toBlock = targetHistory[historyIndex] || currentHoveredTarget;
          if (toBlock) {
            confirmAndBlockElement(toBlock);
          }
          return;
        }
      }

      function confirmAndBlockElement(el) {
        if (isLegitimateMainMediaPlayer(el)) {
          showToast('🛡️ Được bảo vệ: Đây là trình phát video/audio chính của trang!', false);
          stopTargetPicker();
          return;
        }

        const selector = getRobustSelector(el);
        if (!selector) {
          showToast('⚠️ Không thể xác định phần tử để chặn!', false);
          stopTargetPicker();
          return;
        }
        blockElement(el);
        stopTargetPicker();
        showToast(`Đã chặn thành công: ${selector.length > 25 ? selector.substring(0, 25) + '...' : selector}`, true);
      }

      function onScrollPicker() {
        if (!isTargetPickerActive) return;
        const current = targetHistory[historyIndex] || currentHoveredTarget;
        if (current && current.isConnected) {
          updateOverlay(current, true);
        }
      }

      window.addEventListener('mousemove', onMouseMove, true);
      window.addEventListener('click', onClick, true);
      window.addEventListener('touchstart', onTouchStartPicker, { capture: true, passive: false });
      window.addEventListener('keydown', onKeyDown, true);
      document.addEventListener('keydown', onKeyDown, true);
      window.addEventListener('keyup', onKeyDown, true);
      document.addEventListener('keyup', onKeyDown, true);
      window.addEventListener('scroll', onScrollPicker, { capture: true, passive: true });

      pickerCleanup = () => {
        window.removeEventListener('mousemove', onMouseMove, true);
        window.removeEventListener('click', onClick, true);
        window.removeEventListener('touchstart', onTouchStartPicker, true);
        window.removeEventListener('keydown', onKeyDown, true);
        document.removeEventListener('keydown', onKeyDown, true);
        window.removeEventListener('keyup', onKeyDown, true);
        document.removeEventListener('keyup', onKeyDown, true);
        window.removeEventListener('scroll', onScrollPicker, true);
        const cStyle = document.getElementById('adblock-max-cursor-override');
        if (cStyle && cStyle.parentNode) cStyle.remove();
        const pStyle = document.getElementById('adblock-max-picker-style');
        if (pStyle && pStyle.parentNode) pStyle.remove();
        if (pickerOverlay && pickerOverlay.parentNode) pickerOverlay.remove();
        if (pickerBadge && pickerBadge.parentNode) pickerBadge.remove();
        pickerOverlay = null;
        pickerBadge = null;
        isTargetPickerActive = false;
        currentHoveredTarget = null;
        isLocked = false;
        targetHistory = [];
        historyIndex = 0;
      };

      // Check if target was pre-selected (via context menu on an element or info URL)
      if (initialElement && initialElement.nodeType === 1 && initialElement !== document.body && initialElement !== document.documentElement) {
        lockElement(initialElement);
      } else if (info && (info.srcUrl || info.frameUrl)) {
        let matched = null;
        try {
          const rawUrl = info.srcUrl || info.frameUrl;
          const cleanUrl = rawUrl.split('?')[0].split('#')[0];
          const filename = cleanUrl.split('/').filter(Boolean).pop();
          if (filename && filename.length > 4) {
            matched = document.querySelector(`img[src*="${CSS.escape(filename)}"], iframe[src*="${CSS.escape(filename)}"]`);
          }
          if (!matched) {
            matched = document.querySelector(`img[src="${CSS.escape(rawUrl)}"], iframe[src="${CSS.escape(rawUrl)}"]`);
          }
        } catch(e) {}
        if (matched) {
          lockElement(matched);
        } else {
          isLocked = false;
          targetHistory = [];
          historyIndex = 0;
          currentHoveredTarget = null;
          if (pickerOverlay) pickerOverlay.style.display = 'none';
          renderInstructionBadge();
        }
      } else {
        isLocked = false;
        targetHistory = [];
        historyIndex = 0;
        currentHoveredTarget = null;
        if (pickerOverlay) pickerOverlay.style.display = 'none';
        renderInstructionBadge();
      }
    }

    function stopTargetPicker() {
      if (pickerCleanup) {
        pickerCleanup();
        pickerCleanup = null;
      }
    }

    // Unified message listener (Settings updates, Target Picker, Context Menu)
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
        if (!msg) return;

        if (msg.type === 'SET_ENABLED_STATE') {
          updateEnabledState(msg.enabled !== false, msg.disabledDomains || customWhitelistedDomains);
          if (sendResponse) sendResponse({ success: true, enabled: currentEnabledState });
          return true;
        }

        if (msg.type === 'START_MANUAL_BLOCK' || msg.type === 'START_TARGET_PICKER') {
          startTargetPicker(lastRightClickedElement, msg.info);
          if (sendResponse) sendResponse({ success: true, active: isTargetPickerActive });
          return true;
        }

        if (msg.type === 'STOP_TARGET_PICKER') {
          stopTargetPicker();
          if (sendResponse) sendResponse({ success: true });
          return true;
        }

        if (msg.type === 'TRIGGER_MAILTO' && msg.url) {
          try {
            const a = document.createElement('a');
            a.href = msg.url;
            a.style.display = 'none';
            (document.body || document.documentElement).appendChild(a);
            a.click();
            setTimeout(() => { try { a.remove(); } catch (e) {} }, 500);
            if (sendResponse) sendResponse({ success: true });
          } catch(err) {
            if (sendResponse) sendResponse({ success: false, error: err.message });
          }
          return true;
        }
      });
    }

    // Custom event listener for testing / scripting
    window.addEventListener('adblock-max-test-picker', () => {
      startTargetPicker(lastRightClickedElement, null);
    });
  
    // Mobile Gesture: 3-Finger Tap quickly toggles Target Mode on/off
    document.addEventListener('touchstart', (e) => {
      if (!currentEnabledState) return;
      if (e.touches && e.touches.length === 3) {
        if (isTargetPickerActive) {
          stopTargetPicker();
        } else {
          startTargetPicker(null, null);
        }
      }
    }, { passive: true });
  
    function applyManualFilters(domainSelectors, globalSelectors) {
      let selectors = (domainSelectors || []).concat(globalSelectors || []);
      if (isYtDomain) {
        // Protect YouTube player, Miniplayer, Account Switcher popup container, and layout from accidental user Target Picker rules
        selectors = selectors.filter(s => {
          if (!s || typeof s !== 'string') return false;
          const lower = s.toLowerCase();
          if (
            lower.includes('movie_player') ||
            lower.includes('html5-video-player') ||
            lower.includes('html5-main-video') ||
            lower.includes('ytd-player') ||
            lower.includes('ytd-watch-flexy') ||
            lower.includes('miniplayer') ||
            lower.includes('popup-container') ||
            lower.includes('iron-dropdown') ||
            lower.includes('paper-dialog') ||
            lower.includes('masthead') ||
            lower.includes('topbar') ||
            lower.includes('avatar') ||
            lower.includes('account') ||
            lower.includes('multi-page-menu') ||
            lower.includes('ytd-app') ||
            lower.includes('page-manager') ||
            lower.includes('#player') ||
            lower.includes('#content') ||
            lower.includes('ytp-') ||
            lower === 'video' ||
            lower === 'body' ||
            lower === 'html' ||
            lower === 'div'
          ) {
            return false;
          }
          return true;
        });
      }
      let styleEl = document.getElementById('adblock-max-manual-filters');
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'adblock-max-manual-filters';
        document.documentElement.appendChild(styleEl);
      }
      if (selectors.length === 0) {
        styleEl.textContent = '';
        return;
      }
      const css = selectors.map(s => s + ' { display: none !important; visibility: hidden !important; opacity: 0 !important; pointer-events: none !important; }').join('\n');
      styleEl.textContent = css;
    }
  
    function refreshManualFilters() {
      if (!isContextValid()) return;
      try {
        chrome.storage.local.get(['manualFilters', 'customBlockedSelectors'], (res) => {
          const domain = window.location.hostname;
          const domainRules = (res && res.manualFilters && res.manualFilters[domain]) ? res.manualFilters[domain] : [];
          const globalRules = (res && res.customBlockedSelectors) ? res.customBlockedSelectors : [];
          applyManualFilters(domainRules, globalRules);
        });
      } catch (e) {}
    }

    let dynamicCosmeticStyle = null;
    function applyDynamicCosmetics(selectors) {
      if (!selectors || selectors.length === 0) {
        if (dynamicCosmeticStyle) dynamicCosmeticStyle.textContent = '';
        return;
      }
      if (!dynamicCosmeticStyle) {
        dynamicCosmeticStyle = document.createElement('style');
        dynamicCosmeticStyle.id = 'adblock-max-dynamic-cosmetics';
        document.documentElement.appendChild(dynamicCosmeticStyle);
      }
      dynamicCosmeticStyle.textContent = selectors.join(',\n') + ' { display: none !important; visibility: hidden !important; opacity: 0 !important; pointer-events: none !important; }';
    }

    function refreshDynamicCosmetics() {
      if (isYtDomain || isEmbeddedPlayerFrame || !isContextValid() || isCurrentPageWhitelisted()) return;
      try {
        chrome.storage.local.get(['dynamicDomainCosmetics'], (res) => {
          if (!res) return;
          const domainMap = res.dynamicDomainCosmetics || {};
          const host = window.location.hostname.toLowerCase();
          
          const combined = [];
          // Match domain-specific rules (e.g. from ABPVN, uBlock, EasyList) ONLY for current site
          Object.keys(domainMap).forEach(dom => {
            if (host === dom || host.endsWith('.' + dom) || dom.endsWith('.' + host)) {
              const domRules = domainMap[dom] || [];
              combined.push(...domRules);
            }
          });

          if (combined.length > 0) {
            applyDynamicCosmetics(combined);
          } else if (dynamicCosmeticStyle) {
            dynamicCosmeticStyle.textContent = '';
          }
        });
      } catch (e) {}
    }
  
    // Load filters on start
    refreshManualFilters();
    refreshDynamicCosmetics();
  
    // Watch storage changes for manual, custom, and dynamic online rules
    if (isContextValid()) {
      try {
        chrome.storage.onChanged.addListener((changes, areaName) => {
          if (areaName === 'local') {
            if (changes.manualFilters || changes.customBlockedSelectors) {
              refreshManualFilters();
            }
            if (changes.dynamicCosmeticFilters || changes.dynamicDomainCosmetics) {
              refreshDynamicCosmetics();
            }
          }
        });
      } catch (e) {}
    }
    // === motphimc.app PopupAd Guardian ===
    // Radix UI Dialog popup overlay renders after 1500ms delay;
    // CSS alone can't catch it reliably, so we use a MutationObserver.
    (function motphimPopupGuard() {
      if (!currentEnabledState || isCurrentPageWhitelisted() || !window.location.hostname.includes('motphimc')) return;

      const GAMBLING_HREFS = [
        'rikvip', 'rikvipchinhhang', '78win', 'adcenter', 'bom88', 'gem88',
        'net88', 'uk88', 'vsbet', 'musicskins', '789bet', 'fun88', 'kubet'
      ];

      function isPopupOrOverlay(el) {
        if (!el || !el.classList) return false;
        const cls = (typeof el.className === 'string') ? el.className : (el.getAttribute && el.getAttribute('class')) || '';
        if (typeof cls !== 'string') return false;
        // Radix Dialog overlay uses z-[9998], modal uses z-[9999]
        if (cls.includes('z-[9998]') || cls.includes('z-[9999]')) return true;
        // dialog role with gambling link inside
        if (el.getAttribute && (el.getAttribute('role') === 'dialog' || el.getAttribute('aria-modal') === 'true')) {
          const links = el.querySelectorAll ? el.querySelectorAll('a[href]') : [];
          for (const a of links) {
            if (GAMBLING_HREFS.some(kw => (a.href || '').toLowerCase().includes(kw))) return true;
          }
          const imgs = el.querySelectorAll ? el.querySelectorAll('img[src]') : [];
          for (const img of imgs) {
            if (GAMBLING_HREFS.some(kw => (img.src || '').toLowerCase().includes(kw))) return true;
          }
        }
        return false;
      }

      function scanAndRemovePopups(root) {
        if (!root || isInsideVideoPlayer(root)) return;
        const candidates = (root || document).querySelectorAll(
          '[class*="z-[9998]"], [class*="z-[9999]"], [role="dialog"], [aria-modal="true"]'
        );
        candidates.forEach(el => {
          if (!isInsideVideoPlayer(el) && isPopupOrOverlay(el)) {
            el.remove();
            console.log('[Anti Pop-Under] Removed motphimc popup overlay:', (typeof el.className === 'string' ? el.className : (el.getAttribute && el.getAttribute('class'))) || el.tagName);
            scheduleJanitorSweep();
          }
        });
        // Also reset body overflow if it was locked by the popup
        scheduleJanitorSweep();
      }

      const popupObserver = new MutationObserver((mutations) => {
        for (const mut of mutations) {
          if (isInsideVideoPlayer(mut.target)) continue;
          for (const node of mut.addedNodes) {
            if (node.nodeType === 1) {
              if (isInsideVideoPlayer(node)) continue;
              if (isPopupOrOverlay(node)) {
                node.remove();
                scheduleJanitorSweep();
              } else {
                // Check children of added node
                scanAndRemovePopups(node);
              }
            }
          }
        }
      });

      const startObserver = () => {
        if (document.body) {
          popupObserver.observe(document.body, { childList: true, subtree: true });
          // Also scan immediately in case popup already exists
          scanAndRemovePopups(document);
        }
      };

      if (document.body) {
        startObserver();
      } else {
        document.addEventListener('DOMContentLoaded', startObserver, { once: true });
      }
    })();
    // === END motphimc.app PopupAd Guardian ===

    // === 91porn / 91porna Landing Modal Guardian ===
    // Ngăn chặn #tip_modal gây khóa màn hình bằng .modal-backdrop và .modal-open
    (function porn91ModalGuard() {
      const host = window.location.hostname.toLowerCase();
      if (!host.includes('91porn')) return;

      try {
        const d = new Date();
        const todayStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        localStorage.setItem('__landing_modal_at__', todayStr);
      } catch (e) {}

      function clean91PornModal() {
        const tipModal = document.getElementById('tip_modal') || document.querySelector('.dx-modal');
        if (tipModal) {
          const dismissBtn = tipModal.querySelector('[data-dismiss="modal"], .close, .btn-primary');
          if (dismissBtn) {
            try { dismissBtn.click(); } catch(e) {}
          }
          tipModal.remove();
        }

        // Chỉ gỡ bỏ backdrop nếu modal đăng nhập hợp lệ (#login_modal) KHÔNG đang mở
        const loginModal = document.getElementById('login_modal');
        const isLoginOpen = loginModal && (
          loginModal.classList.contains('in') ||
          (window.getComputedStyle(loginModal).display !== 'none' && window.getComputedStyle(loginModal).visibility !== 'hidden')
        );

        if (!isLoginOpen) {
          const backdrops = document.querySelectorAll('.modal-backdrop, .dx-overlay');
          backdrops.forEach(b => b.remove());

          if (document.body) {
            document.body.classList.remove('modal-open');
            if (document.body.style.overflow === 'hidden') document.body.style.overflow = '';
            if (document.body.style.position === 'fixed') document.body.style.position = '';
          }
          if (document.documentElement) {
            document.documentElement.classList.remove('modal-open');
            if (document.documentElement.style.overflow === 'hidden') document.documentElement.style.overflow = '';
          }
        }
      }

      clean91PornModal();

      const observer = new MutationObserver(() => {
        if (document.getElementById('tip_modal') || document.querySelector('.dx-modal, .modal-backdrop, .dx-overlay')) {
          clean91PornModal();
        }
      });

      const startObs = () => {
        if (document.body) {
          observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
        }
        clean91PornModal();
      };

      if (document.body) {
        startObs();
      } else {
        document.addEventListener('DOMContentLoaded', startObs, { once: true });
      }

      let count = 0;
      const t = setInterval(() => {
        clean91PornModal();
        if (++count > 25) clearInterval(t);
      }, 150);
    })();
    // === END 91porn / 91porna Landing Modal Guardian ===


    // === UNIVERSAL FLOATING AD & ANTI-ADBLOCK POPUP GUARDIAN ===
    // Neutralizes self-healing floating popups, TikTok-style vertical overlays,
    // top/bottom floaters, and transparent clickjack overlays across tube/streaming sites.
    (function universalFloatingAdGuardian() {
      if (!currentEnabledState || isCurrentPageWhitelisted()) return;
      if (window.location.hostname.includes('youtube.com')) return;

      const AD_FRAME_DOMAINS = [
        'wpadmngr', 'wpshsdk', 'exosrv', 'exoclick', 'realsrv', 'magsrv', 'trafficjunky',
        'tsyndicate', 'adsterra', 'hilltopads', 'popcash', 'popads', 'monetag', 'clickadu',
        'adxad', 'adxadserv', 'adtng', 'etahub', 'stripchat', 'chaturbate', 'juicyads', 'cpmgate',
        'frozepriceless', 'linkroyal', 'ethnicexpressions', 'deloplen', 'adtrue',
        'eyebrowscrambledlater', 'onclickmax', 'visariomedia', 'zlinkm', 'splash.php',
        'kettledroopingcontinuation', 'protrafficinspector'
      ];

      function isFloatingAdElement(el) {
        if (!el || el.nodeType !== 1) return false;
        if (isInsideVideoPlayer(el) || isVideoPlayerOrControls(el)) return false;
        if (el === document.body || el === document.documentElement) return false;
        // Never touch target picker UI
        if (isExtensionElement(el)) return false;

        try {
          const tag = el.tagName.toLowerCase();
          const id = getSafeId(el).toLowerCase();
          const cls = (typeof el.className === 'string') ? el.className.toLowerCase() : '';

          // 0. Explicit Adsterra Social Bar container, ExoClick ad block, Clickadu Mobile Spot or splash
          if (id.startsWith('atcontainer') || id.includes('atcontainer') || cls.includes('atcontainer') ||
              cls.includes('adsbyexoclick') || id.includes('exoclick') ||
              id.includes('clb-spot') || id.startsWith('__clb') || cls.includes('clb-spot') ||
              (el.getAttribute && (el.getAttribute('data-zoneid') || el.getAttribute('data-ad-id')))) {
            return true;
          }
          
          // 1. Check if it is an iframe from known ad networks
          if (tag === 'iframe') {
            const src = (el.src || el.getAttribute('data-src') || '').toLowerCase();
            if (AD_FRAME_DOMAINS.some(d => src.includes(d))) return true;
          }

          // 2. Check if element contains an ad iframe
          if (el.querySelector) {
            const iframes = el.querySelectorAll('iframe');
            for (let i = 0; i < iframes.length; i++) {
              const src = (iframes[i].src || iframes[i].getAttribute('data-src') || '').toLowerCase();
              if (AD_FRAME_DOMAINS.some(d => src.includes(d))) return true;
            }
          }

          // 3. Detect high-z-index floating overlays & dialogs
          const style = window.getComputedStyle(el);
          const pos = style.position;
          const zIndex = parseInt(style.zIndex, 10);

          if (pos === 'fixed' || pos === 'absolute') {
            // A. Invisible full-screen clickjack overlay
            if (zIndex >= 999) {
              const rect = el.getBoundingClientRect();
              const width = rect.width || el.offsetWidth || 0;
              const height = rect.height || el.offsetHeight || 0;
              const vw = window.innerWidth || document.documentElement.clientWidth || 1000;
              const vh = window.innerHeight || document.documentElement.clientHeight || 800;
              const opacity = parseFloat(style.opacity);

              let bgAlpha = 1;
              const bg = style.backgroundColor || '';
              const bgMatch = bg.match(/rgba\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*,\s*([\d.]+)\s*\)/);
              if (bgMatch && bgMatch[1]) {
                bgAlpha = parseFloat(bgMatch[1]);
              } else if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)' || (bg.startsWith('rgba(') && bg.endsWith(', 0)'))) {
                bgAlpha = 0;
              }
              const isTransparent = opacity < 0.15 || bgAlpha < 0.15 || style.visibility === 'hidden';
              const coversViewport = (width >= vw * 0.75 && height >= vh * 0.75) ||
                                     (rect.top <= 10 && rect.left <= 10 && rect.bottom >= (vh - 10) && rect.right >= (vw - 10));

              if (coversViewport && isTransparent) {
                // Confirm it has no genuine user inputs, media, or legitimate form
                const text = (el.textContent || '').trim();
                const hasSubstantialText = text.length > 50 && !/quảng cáo|advertisement|sponsor|click|tiếp tục/i.test(text);
                const hasInteractiveControls = el.querySelector('dialog, form, input:not([type="hidden"]), select, textarea, button[type="submit"]');
                if (!hasSubstantialText && !hasInteractiveControls) {
                  return true;
                }
              }
            }

            // B. Floating popup dialog with ad attributes (e.g. z-index >= 1000)
            if (zIndex >= 1000) {
              const text = (el.textContent || '').toLowerCase();
              const hasFake18OrAd = text.includes('over 18 years old') ||
                                    text.includes('confirm that you are over') ||
                                    text.includes('watch full video') ||
                                    text.includes('install app') ||
                                    text.includes('advertisement') ||
                                    text.includes('trending now') ||
                                    text.includes('nhận hoa hồng') ||
                                    text.includes('quảng cáo');
              const elClassStr = (typeof el.className === 'string') ? el.className : (el.getAttribute && el.getAttribute('class')) || '';
              const hasAdClass = /(?:popup|banner|overlay|floater|catfish|ad-|ads-|_ad|adfloat|floatad|floating)/i.test(typeof elClassStr === 'string' ? elClassStr : '') ||
                                 /(?:popup|banner|overlay|floater|catfish|ad-|ads-|_ad|adfloat|floatad|floating)/i.test(getSafeId(el));
              if (hasFake18OrAd && (hasAdClass || zIndex >= 9000 || el.querySelector('video, iframe, button'))) {
                return true;
              }
              if (zIndex >= 99990 && (hasFake18OrAd || hasAdClass)) {
                return true;
              }
            }
          }
        } catch (e) {}
        return false;
      }

      function sweepFloatingAds(root) {
        if (isEmbeddedPlayerFrame || !currentEnabledState || isCurrentPageWhitelisted()) return;
        try {
          const target = root || document;
          // Look for candidates: iframes and fixed/absolute containers
          const iframes = target.querySelectorAll('iframe');
          iframes.forEach(ifr => {
            if (isFloatingAdElement(ifr)) {
              let container = ifr.parentElement;
              // If parent is a dedicated floating wrapper, remove the wrapper
              if (container && container !== document.body && container.childElementCount <= 2) {
                const cs = window.getComputedStyle(container);
                if (cs.position === 'fixed' || cs.position === 'absolute') {
                  container.innerHTML = '';
                  container.remove();
                  return;
                }
              }
              ifr.remove();
            }
          });

          // Directly purge Adsterra atContainers, ExoClick splash & popups
          const adContainers = target.querySelectorAll('[id^="atContainer-"], [id*="atContainer-"], [class*="atContainer-"], [id*="at-container"], .adsbyexoclick, ins[data-zoneid], iframe[src*="splash.php"], #cboxOverlay, #colorbox:has(iframe)');
          adContainers.forEach(c => {
            try {
              c.innerHTML = '';
              c.remove();
            } catch (e) {}
          });

          // Check fixed elements on top of body
          const candidates = target.querySelectorAll('body > div, body > a, [style*="fixed"], [style*="z-index"], [class*="popup"], [class*="overlay"], [class*="floater"]');
          candidates.forEach(el => {
            if (isFloatingAdElement(el)) {
              el.innerHTML = '';
              el.remove();
              scheduleJanitorSweep();
            }
          });
        } catch (e) {}
      }

      // Auto-bypass TVC preroll ad iframe on movie sites (e.g. hotphimvn.store / mflix.store)
      // When adblock blocks the TVC ad, the player gets stuck on a black screen without sending tvc:done.
      // Auto-dispatch tvc:done so the page immediately loads the real movie player without delay.
      const checkTvcIframe = () => {
        try {
          const tvcIframe = document.getElementById('tvc-iframe') || document.querySelector('iframe[src*="/ajax/tvc"]');
          if (tvcIframe) {
            window.postMessage('tvc:done', '*');
          }
        } catch (e) {}
      };

      // MutationObserver to neutralize self-healing/resurrection popups instantly before paint
      const guardianObserver = new MutationObserver((mutations) => {
        if (isEmbeddedPlayerFrame || !currentEnabledState || isCurrentPageWhitelisted()) return;
        checkTvcIframe();
        for (const mut of mutations) {
          for (const node of mut.addedNodes) {
            if (node.nodeType === 1) {
              if (isInsideVideoPlayer(node) || isMovieBannerOrPoster(node)) continue;
              if (isFloatingAdElement(node)) {
                node.innerHTML = '';
                node.remove();
              } else if (node.querySelectorAll) {
                sweepFloatingAds(node);
              }
            }
          }
        }
      });

      const initGuardian = () => {
        if (isEmbeddedPlayerFrame) return;
        checkTvcIframe();
        if (document.body) {
          guardianObserver.observe(document.body, { childList: true, subtree: true });
          sweepFloatingAds(document);
        }
      };

      if (document.body) {
        initGuardian();
      } else {
        document.addEventListener('DOMContentLoaded', initGuardian, { once: true });
      }

      // Initial fast sweep intervals for delayed ad scripts
      let sweeps = 0;
      const interval = setInterval(() => {
        checkTvcIframe();
        sweepFloatingAds(document);
        if (++sweeps > 20) clearInterval(interval);
      }, 300);
    })();
    // === END UNIVERSAL FLOATING AD & ANTI-ADBLOCK POPUP GUARDIAN ===

    // === UNIVERSAL EMBEDDED PLAYER AD AUTO-SKIPPER ===
    // Automatically clicks pre-roll/video ad skip buttons and fast-forwards ads in embedded players
    (function () {
      if (!currentEnabledState || isCurrentPageWhitelisted() || isYtDomain) return;
      const SKIP_SELECTORS = [
        '.jw-skip', '.jw-skip-button', '.jw-ad-skip-button', '.jw-skip-icon', '.jw-skippable',
        '.video-ads .ad-skip-button', '.video-ad-skip', '.skip-ad', '.ad-skip',
        '.vjs-skip-ad-button', '.fluid_ad_skip_button', '.art-ad-skip', '.dplayer-ad-skip',
        '[class*="skip-ad" i]', '[class*="ad-skip" i]', '[id*="skip-ad" i]', '[id*="ad-skip" i]'
      ];

      const trySkipVideoAds = () => {
        try {
          for (const sel of SKIP_SELECTORS) {
            const btns = document.querySelectorAll(sel);
            for (const btn of btns) {
              try {
                if (btn.__ws_clicked) continue;
                const style = window.getComputedStyle ? window.getComputedStyle(btn) : null;
                if (style && (style.display === 'none' || style.visibility === 'hidden') && !btn.classList.contains('jw-skip')) {
                  continue;
                }
                btn.__ws_clicked = true;
                btn.click();
              } catch (e) {}
            }
          }

          // Fast-forward video ad elements in JWPlayer
          const adPlayer = document.querySelector('.jwplayer.jw-flag-ads, .jw-media-ad');
          if (adPlayer) {
            const adVideo = adPlayer.querySelector('video');
            if (adVideo && !adVideo.__ws_ff) {
              adVideo.__ws_ff = true;
              adVideo.muted = true;
              if (Number.isFinite(adVideo.duration) && adVideo.duration > 0) {
                adVideo.currentTime = adVideo.duration;
              } else {
                adVideo.playbackRate = 16;
              }
            }
          }
        } catch (e) {}
      };

      if (typeof MutationObserver !== 'undefined') {
        const adObserver = new MutationObserver(trySkipVideoAds);
        adObserver.observe(document.documentElement || document, { childList: true, subtree: true });
      }
      const adInterval = setInterval(trySkipVideoAds, 250);
      setTimeout(() => {
        clearInterval(adInterval);
        setInterval(trySkipVideoAds, 1000);
      }, 15000);
    })();
    // === END UNIVERSAL EMBEDDED PLAYER AD AUTO-SKIPPER ===

})();

