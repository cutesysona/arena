# ArenaPass 5.8

## Quick setup
Start with START_HERE.txt for the existing Render service. Keep your PostgreSQL URL and environment scope unchanged. Use the whole release including public/media, public/assist.js, public/help-topics.js, public/watch.js, lib/assistant.js and lib/release.json. No database schema change is required. Replace any previously shared secrets privately before publishing.

## Video discovery
Select a video in YouTube. Regular videos open at the top, with related titles alongside on wide screens and below on phones. The list prioritizes matching channels and title words, then uses other available results. Shorts retain swipe navigation. YouTube controls whether an embed is allowed to play or autoplay. The external link remains available.

Keep a working YOUTUBE_API_KEY on the server for live results. Without it the app uses a limited sample catalog. Suggestions and spelling correction use public titles and channels seen in this page plus common searches. You can choose the original query. This avoids a paid quota request on every keystroke. It cannot correct every unfamiliar word.

Select Hindi or English beside the microphone and allow microphone access on HTTPS or localhost. A chime signals activation. The listening indicator shows when recognition starts. Tap again to stop. Browser speech recognition may use the browser provider's voice service. If unsupported or denied, use the text field.

## Audio guides
In Rewards choose Original audio, Hindi or English. Original plays the available recording, preferring Hindi where both exist. There are 12 Hindi and 12 English clips. A selected language without a recording uses device speech if available. Tap a speaker again to stop, or choose another topic. Text stays available for devices without speech.

## Live tournament alerts
Open the bell to preview or mute the chime on this browser. Sound starts enabled and needs a tap or keypress to unlock. Open a separate guest browser and tap the page. As host, change an upcoming tournament to Live and save. On the next refresh, look for the banner and select View. The bell also lists the announcement. The chime plays once per tournament on that browser. This is an in-page alert, not a closed-browser push service. No additional keys are needed.

## Booking
Check Player details and the optional promo panel in dark and light modes. Narrow phones stack the roster fields.

## Support
Open the headset button or Contact → Ask AI. Hindi/Hinglish and English replies are available. The local assistant matches questions against the included topic guide, including basic spelling variations. It cannot inspect accounts or change bookings. Use Message team to review the last question before sending a private ticket. Sign-in is required for tickets. Players see replies in Contact, creators in Tickets, and the owner reviews Tickets. Existing messages and attachments expire after seven days.

Optional generative replies require these two private Render environment variables:
- OPENAI_API_KEY with your own server-side API key
- ARENA_HELP_MODEL with a text model ID available on your API account that supports the Responses API
Save and deploy. A signed-in user can opt in for each typed question. Only their question and the public help instructions are sent to the provider. Do not type secrets. Usage can incur API charges. Limits are 12 per user and 100 total per UTC day per server process, reset on restart. Set provider spending controls as appropriate. The app falls back to the local guide on errors. No account data, payment or ticket actions are available to the model.

## Smoke test
Try typing “fre fire”, opening a suggested video, switching to another and closing. Ask “मुझे टूर्नामेंट स्लॉट बुक करना है” and choose Message team. Verify the draft before sending. In Rewards, play Invite friends and then Copy link to check that only one audio clip plays. Verify your existing accounts after a restart.
