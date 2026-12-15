# Changelog

## 0.9.0

### Changes since 0.6.0

- Read translated paragraphs as they arrive. Pause, resume, cancel or minimize progress without losing your place.
- Compare a paragraph with its source from the reading or editing menu. Links, tags, images, embeds and mobile gestures keep their normal menus.
- Follow the `译自` property back to the original, update an existing translation or save a new copy in a chosen folder.
- Check missing API keys before sending text. Review the provider and destination on first use.
- Optionally use a locally installed Codex CLI on macOS for one note or as the selected provider. Local checkpoints allow interrupted translations to resume.

### Upgrading

Existing provider settings are retained. New installations default to Google. Older translations without a `译自` link are not automatically associated with their sources. Check for an existing file before making another copy.

## 0.8.1

- Preview completed paragraphs in order for all translation providers.
- Compare paragraphs from the reading view context menu.
- Open settings for missing API keys and explain service errors.
- Keep progress visible on text clicks and provide a minimize button.
- Show saved progress on cancellation and let users clear local subscription checkpoints.
- Distinguish updates from new copies, protect concurrent edits and support a custom translation folder.

## 0.8.0

- Preserve Obsidian links, embeds, relative Markdown destinations and formatting while translating visible text.
- Confirm each provider on first use. Offer existing translations before making another copy.
- Pause, resume or cancel from the progress notice. Keep focus on the current note when a background translation finishes.
- Replace subscription previews with the saved note in the same tab and compare translated paragraphs against the original.
- Record the source note in a `译自` property, so existing translations and paragraph comparison also work on other devices and for synced notes.
- Match paragraphs individually: editing one paragraph no longer disables comparison for the whole note.
- Offer to update the existing translation in place when the source changes, with a warning if the translation was edited by hand.

## 0.7.3

- Keep the opening subscription batch small and group later text into requests of up to 32 fragments or 12,000 characters. Interrupted translations from earlier versions resume with their original batches.

## 0.7.2

- Show a live Markdown reading tab during ChatGPT subscription translations. Give the opening paragraphs their own batch and append subsequent paragraphs in source order as they finish.
- Keep the reader’s place when saving the complete note. Existing interrupted translations can continue from checkpoints written by 0.7.1.

## 0.7.1

- Save completed subscription batches locally. Run the translation command on the same source note to resume after a timeout or restart.
- Show completed fragments, active batches and a cooldown countdown. On a temporary Codex rate limit, wait outside the translation timeout and retry the affected batch once with reduced concurrency.

## 0.7.0

- Add ChatGPT subscription translation on macOS through the signed-in Codex CLI, with structured batches and up to two batches in flight.

- Translate independent body fragments through one bounded queue per note and reuse identical fragments. Google defaults to three workers and retries temporary failures.
- Support GPT-5 mini’s request parameters and show setup instructions when OpenAI or DeepL credentials are missing.

## 0.6.0 — 2026-09-22

- Add a dedicated DeepSeek provider using the official API endpoint and user-supplied API key.
- Store the DeepSeek key in Obsidian SecretStorage.
- Add DeepSeek model and concurrency controls with a safe default of two concurrent chunks.
- Retry rate-limit and temporary server failures with bounded exponential backoff.
- Add regression tests for retry behavior and DeepSeek secret migration.
- Add dedicated OpenAI and Claude providers with separate API keys, model presets, concurrency controls, and retry handling.
- Remove the unverified custom-compatible option from the settings menu while retaining legacy configuration compatibility.
- Rewrite the product description, provider guide, and privacy documentation to match the supported feature set.

## 0.5.1

- Preserve inline and display LaTeX math during translation, including `$...$`, `$$...$$`, `\\(...\\)`, and `\\[...\\]` forms.
- Preserve math expressions used inside Markdown link labels.
- Add regression tests that simulate an LLM altering math delimiters and TeX commands.

## 0.5.0

- Translate the filename even when a note has no `title` property.
- Create a numbered copy instead of overwriting an existing translation.
- Split very long paragraphs so provider request limits are respected.
- Preserve Markdown spacing around fenced code blocks across translation providers.
- Protect Markdown link destinations and bare URLs from translation-provider changes.
- Add configurable LLM translation concurrency from 1 to 6, defaulting to 2.
- Store API keys in Obsidian SecretStorage when available and migrate existing keys automatically.
- Mask API keys in the settings interface and add regression tests for core helpers.

## 0.4.0

- Initial public release.
