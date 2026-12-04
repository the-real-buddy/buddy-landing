// Sends the form to /api/waitlist, which vercel.json passes to the app's POST /waitlist.
const form = document.getElementById("form");
const button = form.querySelector("button");
const error = document.getElementById("error");

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const body = Object.fromEntries(new FormData(form));
  button.disabled = true;
  error.textContent = "";
  try {
    const response = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(20000),
    });
    if (response.status === 204) {
      document.getElementById("done-email").textContent = body.email;
      form.hidden = true;
      document.getElementById("done").hidden = false;
      // Last, so analytics failing can't undo the receipt shown above.
      window.posthog?.capture("waitlist_submitted");
      return;
    }
    const answer = await response.json().catch(() => ({}));
    error.textContent = response.status === 400 && answer.message ? answer.message : "couldn't take that just now. try again.";
  } catch {
    error.textContent = "couldn't reach buddy. check your connection.";
  } finally {
    button.disabled = false;
  }
});
