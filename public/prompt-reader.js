// The TV receives the same round repeatedly through SSE and reconnect polling.
// Remember only which public round was heard. Never persist the text or votes.
export function createPromptReader({ speak, stop, remembered, remember, now = Date.now }) {
  let activeKey, deadline, heardKey = remembered?.();
  function cancel() {
    if (activeKey !== undefined) stop();
    activeKey = undefined;
  }
  function update(prompt, { enabled, expires = 0 }) {
    const [key, text, clips] = prompt ?? [];
    deadline = expires;
    if (!enabled || !key || (deadline && deadline <= now())) return cancel();
    if (key === activeKey) return;
    cancel();
    if (key === heardKey) return;
    activeKey = key;
    speak(text, clips, {
      allowed: () => key === activeKey && (!deadline || now() < deadline),
      onStart: () => {
        if (activeKey !== key) return;
        heardKey = key;
        remember?.(key);
      },
    });
  }
  return { update, cancel };
}
