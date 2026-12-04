// PostHog browser loader; public project token, memory-only persistence.
!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],Object.defineProperty(u,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e}}),Object.defineProperty(u.people,"toString",{configurable:!0,enumerable:!0,writable:!0,value:function(){return u.toString(1)+".people (stub)"}}),o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagResult isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
  posthog.init("phc_oktABFnbbtJhnEQPnbFECTS9EQnioMQyqGFFeidikRdx", {
    api_host: "https://us.i.posthog.com",
    persistence: 'memory',
    autocapture: false,
    disable_session_recording: true
  });

// Carry the landing's utm tags to the waitlist page in its own URL; nothing is stored.
// On click, since the page's links are rendered after load.
document.addEventListener("click", (event) => {
  const link = event.target.closest && event.target.closest('a[href^="/waitlist"]');
  if (link && location.search) link.href = "/waitlist" + location.search;
}, true);

// One switch: buddy-core's `orgs.waitlist`, read through /api/config. Off, every
// waitlist entry button reads "get started" and opens the app; on, or if the answer
// fails or is late, they stay as shipped ("request access" -> /waitlist). A
// MutationObserver covers the buttons the page renders after load.
(() => {
  const APP = "https://app.trybuddynow.com/app/";
  const hero = (link) => /^\/(index)?$/.test(location.pathname) && link.parentElement && link.parentElement.matches("section") && link.parentElement.querySelector(":scope > h1");
  const settle = () => {
    for (const link of document.querySelectorAll('a[href^="/waitlist"], a[data-entry]')) {
      const label = hero(link) ? '<span style="font-size: 9px">▶</span>get started' : "get started";
      if (link.href === APP + location.search && link.innerHTML === label) continue;
      link.dataset.entry = "app";
      link.href = APP + location.search;
      link.innerHTML = label;
    }
  };
  fetch("/api/config", { signal: AbortSignal.timeout(3000) })
    .then((answer) => (answer.ok ? answer.json() : null))
    .then((config) => {
      if (!config || config.waitlist !== false) return;
      settle();
      new MutationObserver(settle).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    })
    .catch(() => {});
})();
