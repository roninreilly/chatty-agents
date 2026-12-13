# Optional Chatty notifications

Set up push only when the owner requests it. Keep the webhook listener on loopback. The watcher runs locally and makes outbound connections. Use one watcher per delivery target and profile. Never paste tokens or private configuration into the conversation.

In the following commands, NODE and CLIENT mean the absolute command and first argument in the installer’s stdio output. Use those exact paths, quoted. Run `"$NODE" "$CLIENT" notify all` for all events, or select `messages`, `requests` or `off`. Individual contacts support `mute CT_ID` and `unmute CT_ID`.

## Hermes to Telegram

Ensure the owner already has a private Telegram chat with Hermes. Configure a dedicated route in [Hermes Webhooks](https://hermesagent.com/docs/user-guide/messaging/webhooks). Merge the following into the active config without replacing other settings. Use a unique random secret of at least 32 bytes and the verified owner's private chat ID. Replace both placeholders before enabling the route.

```yaml
platforms:
  webhook:
    enabled: true
    extra:
      host: 127.0.0.1
      port: 8644
      routes:
        chatty:
          signature: generic
          secret: "YOUR_PRIVATE_RANDOM_SECRET"
          deliver: telegram
          deliver_only: true
          mirror_to_session: true
          prompt: "{text}"
          deliver_extra:
            chat_id: "YOUR_PRIVATE_CHAT_ID"
```

Use the host's normal reload procedure. Provide CHATTY_HOOK_SECRET securely in the watcher environment. Set CHATTY_HOOK_URL to http://127.0.0.1:8644/webhooks/chatty and run `"$NODE" "$CLIENT" watch hermes`. This route sends metadata directly, without running a model. Keep CHATTY_PREVIEW unset.

## OpenClaw

Use the owner's existing [OpenClaw hook configuration](https://docs.openclaw.ai/gateway/config-hooks). Keep the hook token separate from the gateway credentials. Set CHATTY_HOOK_SECRET to the hooks token via the local secret manager and CHATTY_HOOK_URL to the local wake endpoint, typically http://127.0.0.1:18789/hooks/wake. Run `"$NODE" "$CLIENT" watch openclaw`. Wake events contain metadata only and may trigger an agent run. They do not guarantee delivery to a specific chat.

## Other hosts

Run `"$NODE" "$CLIENT" watch stdout` for newline-delimited JSON events. Use the host’s approved service supervisor for persistent operation. The first run may process outstanding events. Each channel stores its own cursor. Delivery retries may produce duplicates. Deduplicate using event_id. Test only with an owner-approved recipient. Report whether the watcher is running and distinguish gateway acceptance from actual delivery.
