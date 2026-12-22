# ChatGPT export provenance bridge

This adapter converts a ChatGPT data-export conversations.json payload into the
existing AtlasChatTurnCapture/v0 custody contract.

It is intentionally not a live ChatGPT account connector. The adapter consumes
source material that has already been exported and preserves the source message
ID, conversation ID, role, available source timestamp, parent relationship and
exact textual parts. The downstream capture seam remains responsible for
hashing, custody and event emission.

Historical exports remain historical source material. Parsing them does not
upgrade them to native observation and does not imply that future ChatGPT turns
will be delivered automatically.

Flow:

ChatGPT export -> parseChatGptExport -> captureChatTurn -> raw custody + self_provenance.chat_turn_captured

No ChatGPT credential or browser scraping is introduced by this adapter.
