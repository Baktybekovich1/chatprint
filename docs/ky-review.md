# Kyrgyz (ky) translations: owner checklist

All of `frontend/src/locales/ky.json` was polished (grammar, case endings, consistent "-сыз" register, "отчет" spelling, plurals: nouns stay singular after numerals). Below are only the strings with brand/tone choices or remaining doubt. Please proofread them with a native ear.

| key | ru | ky | note |
|---|---|---|---|
| landing.title / share.slogan / common.appTitle | Отпечаток вашей переписки | Жазышууңуздун изи | Brand slogan. "из" = trace; alternative: "Жазышууңуздун манжа изи" |
| landing.subtitle | Загрузите экспорт чата из Telegram и узнайте, как вы на самом деле общаетесь | Telegram экспортун жүктөңүз — чындыгында кантип баарлашарыңызды билип аласыз | Headline tone |
| landing.stats.words | слов-«заразок» | жугуштуу сөз | "Заразные" = "жугуштуу" (contagious); OK for slang? |
| landing.privacy.noAi | Никакого ИИ: … | ЖИ жок: кадимки алгоритм эсептейт, текстиңиз эч кайда жөнөтүлбөйт. | "ЖИ" = жасалма интеллект; confirm abbreviation is understood |
| landing.privacy.aggregates | Мы храним только агрегаты… | Биз сандарды жана графиктерди гана сактайбыз, билдирүүлөрүңүздү эмес. | Privacy wording, legal-ish |
| landing.privacy.deleted | Файл переписки удаляется сразу после анализа. | Жазышуу файлы талдоодон кийин дароо өчүрүлөт. | Privacy promise |
| share.consent | Второй участник не давал согласия — подумайте, прежде чем делиться | Экинчи катышуучу макул болгон жок — бөлүшөрдөн мурун ойлонуп алыңыз | Tone |
| share.cta | Проанализируй свою переписку | Өз жазышууңузду талдаңыз | ru is informal "ты", ky is polite "сиз" |
| awards.chatterbox.title | Болтун | Кепчил | Was "Кеп чаар" (unnatural). Alternatives: Лакылдак, Көп сүйлөгөн |
| awards.initiator.title | Инициатор | Баштоочу | |
| awards.speedrunner.title | Спидраннер | Спидраннер | Loanword kept as in ru |
| awards.night_owl.title | Сова | Үкү | Also report.activity.owl |
| awards.reply_master.title | Мастер ответов | Жооп устасы | |
| awards.laugh_maker.title | Комик | Тамашакөй | "joker"; alt: Күлкү чебери |
| awards.emoji_lord.title | Король эмодзи | Эмодзи падышасы | |
| awards.voice_king.title | Король голосовых | Үн падышасы | Was "Үн сүйгүч" (= voice lover) |
| awards.caller.title | Звонарь | Чалуучу | Was "Чалгыч" (sounds like a device) |
| awards.sweetheart.title | Душа нараспашку | Ачык жүрөк | "open heart"; idiom is a free rendering |
| awards.tie | Ничья | Тең | Short label for a tie |
| report.activity.lark | Жаворонок | Торгой | Chronotype, "lark" |
| report.words.profanity | Крепкие выражения | Орой сөздөр | Softer term; alt: Катуу сөздөр |
| report.words.profanityHint | Счётчик скрыт, чтобы не смущать | Эсептегич уят болбосун үчүн жашырылган | |
| report.contagious.hint | Слово пришло от одного и прижилось у другого | Бирөөдөн чыгып, экинчисине жугуп калган сөз | |
| report.response.ignore | Самый долгий игнор | Эң узак көңүл бурбоо | "игнор" slang; alt: Эң узак жоопсуз |
| report.initiative.doubleTexts | Двойных сообщений | Кош билдирүүлөр | |
| report.media.videoNotes | Кружки | Тегерек видеолор | Telegram term for round video |
| report.media.forwarded | Пересланные | Кайра жөнөтүлгөн | Telegram ky UI may use another word |
| report.dynamics.pause | {{days}} дн. тишины, вернулся(-ась) {{name}} | {{days}} күн жымжырттык, {{name}} кайтып келди | Gender-neutral verb is fine in ky |
| report.reactions.thread | Самая длинная ветка | Эң узун жооп чынжыры | |
| report.affection.miss | Скучаю | Сагынам | Was "Сагындым" (past) |
| common.cancel | Отмена | Баш тартуу | Was too long ("Жокко чыгаруу") |
| common.retry | Повторить | Кайра көрүү | Shortened button |
| errors.busy | Сервер занят, попробуйте чуть позже | Сервер бош эмес, бир аздан кийин кайра көрүңүз | |
| errors.internal | Что-то пошло не так | Бир нерсе ката кетти | |

## Групповые чаты (2026-12-06) — черновые строки
- report.sections.interactions.title — «Ким ким менен»
- report.interactions.* — «Ким кимге жооп берет», «Реплай менен жооптор, эң көп жуптар», «Ким кимге реакция басат», «Эң көп жуптар», «Жооптор картасы», «Мамыча — ким жооп берет, сап — кимге», «ким», «Азырынча көрсөтө турган эч нерсе жок»
- report.group.* — «Топтук чат», «Катышуучулар», «Калгандары», «Бөлүмдөрдө {{total}} катышуучунун эң активдүү {{shown}} адамы», «Эң активдүү беш катышуучу», «калгандардан бирөө»
- report.demoKind.* — «Экөөнүн кат алышуусу», «Топтук чат»
- upload step 2 — «Талдагыңыз келген жеке кат алышууну же топту ачыңыз.»
