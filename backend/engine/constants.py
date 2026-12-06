"""Engine constants (spec section 6.1)."""
from datetime import timedelta

SESSION_GAP = timedelta(hours=6)
DAY_START_HOUR = 5
NIGHT_HOURS = range(0, 5)
DOUBLE_TEXT_GAP = timedelta(minutes=15)
LAUGH_WINDOW = timedelta(minutes=5)
CONTAGION_MIN_DAYS = 7
CONTAGION_MIN_ORIGIN_USES = 3
CONTAGION_MIN_ADOPTER_USES = 5
CONTAGION_GROUP_MIN_PRIOR_MESSAGES = 100  # group: the adopter must have written this much without the word
PAUSE_MIN_DAYS = 3
MIN_RESPONSES_FOR_AWARD = 20
GROUP_MIN_AUTHORS = 3  # fewer authors -> a pair report, whatever the chat type
GROUP_SHOWN_LIMIT = 12  # per-person sections of a group report keep only the most active authors
MAX_UPLOAD_BYTES = 500 * 1024 * 1024
