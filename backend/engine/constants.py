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
PAUSE_MIN_DAYS = 3
MIN_RESPONSES_FOR_AWARD = 20
MAX_PARTICIPANTS = 2
MAX_UPLOAD_BYTES = 500 * 1024 * 1024
