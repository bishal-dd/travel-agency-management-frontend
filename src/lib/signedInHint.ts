/**
 * A note in localStorage that this browser was signed in last time. The
 * session lives on the backend, so the home page can only know for sure
 * after asking it; this note lets it stay hidden meanwhile instead of
 * flashing the landing page before redirecting. It's only a hint: the
 * session is always checked, and a stale note is cleared.
 */
const KEY = "hmt:signed-in";

export function rememberSignedIn(signedIn: boolean) {
  try {
    if (signedIn) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    // Private mode or storage blocked: the page just shows, as before.
  }
}

/**
 * Runs as the home page's HTML is read, before anything is drawn: hides the
 * page when the note is there. Shows it again after 4s whatever happens, so
 * a failed check can never leave a blank page. An inline style, so it
 * doesn't depend on the stylesheet.
 */
export const HIDE_IF_SIGNED_IN_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(KEY)})){var b=document.body;b.style.visibility="hidden";setTimeout(function(){b.style.visibility=""},4000)}}catch(e){}`;

/** Shows the page again. */
export function endAuthCheck() {
  document.body.style.visibility = "";
}
