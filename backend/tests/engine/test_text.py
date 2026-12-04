from engine.text import tokenize, normalize_word, lemmas, is_stop, extract_emoji, is_laugh
from engine.lexicon import matches

def test_tokenize_drops_digits_short_and_punct():
    assert tokenize("Привет!! Как дела, 2024 я ok?") == ["привет", "как", "дела", "ok"]

def test_russian_known_word_is_lemmatized():
    assert normalize_word("писала") == "писать"
    assert normalize_word("любимая") == "любимый"

def test_kyrgyz_special_letters_kept_as_is():
    assert normalize_word("сүйөмүн") == "сүйөмүн"
    assert normalize_word("жаңы") == "жаңы"

def test_kyrgyz_without_special_letters_not_mangled():
    assert normalize_word("кандай") == "кандай"
    assert normalize_word("жакшы") == "жакшы"
    # pymorphy3 knows "салам" as a Russian form of "сало" -> must be protected by KY_COMMON
    assert normalize_word("салам") == "салам"

def test_english_suffixes():
    assert normalize_word("messages") == "message"
    assert normalize_word("talking") == "talk"
    assert normalize_word("boss") == "boss"

def test_stopwords_all_languages():
    assert is_stop("и") and is_stop("the") and is_stop("жана")
    assert not is_stop("пицца")

def test_lemmas_keeps_stopwords():
    assert lemmas("я тебя люблю") == ("ты", "любить")   # "я" dropped: len < 2

def test_emoji():
    assert extract_emoji("ахах 😂😂 ok ❤️") == ["😂", "😂", "❤️"]

def test_laugh():
    for t in ["ахахах", "ХАХА", "хехе", "lol", "hahaha", "😂", ")))"]:
        assert is_laugh(t), t
    for t in ["хорошо", "ха", "ok", "))"]:
        assert not is_laugh(t), t

def test_lexicon():
    assert matches("love", "любить")
    assert matches("miss", "сагындым")      # prefix сагын
    assert matches("sorry", "кечирип")      # prefix кечир
    assert matches("thanks", "рахмат")
    assert not matches("love", "пицца")


def test_stopwords_match_normalized_english_forms():
    for w in ["this", "does", "always"]:
        assert is_stop(normalize_word(w)), w


def test_lexicon_matches_normalized_english_forms():
    assert matches("thanks", normalize_word("thanks"))
    assert matches("miss", normalize_word("missing"))


def test_laugh_ahah_not_inside_words():
    for t in ["страхах", "монахах"]:
        assert not is_laugh(t), t
    for t in ["ахах", "ахахах", "ахаха", "АХАХ", "ну ахах"]:
        assert is_laugh(t), t


def test_url_tokens_are_stopwords():
    left = [l for l in lemmas("https www example com") if not is_stop(l)]
    assert left == ["example"]
