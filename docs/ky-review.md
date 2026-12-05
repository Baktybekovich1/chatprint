# Kyrgyz translations to proofread

Format: key | ru | ky draft. All ky strings in `frontend/src/locales/ky.json` are best-effort drafts; the ones I am least sure about:

| key | ru | ky draft |
|---|---|---|
| landing.title | Отпечаток вашей переписки | Жазышуунун изи |
| landing.subtitle | Загрузите экспорт чата из Telegram и узнайте, как вы на самом деле общаетесь | Telegram чатынын экспортун жүктөп, чындыгында кантип сүйлөшкөнүңүздү билиңиз |
| errors.full_account_export | Это экспорт всего аккаунта — выберите один чат | Бул бүт аккаунттун экспорту — бир чатты тандаңыз |
| errors.group_not_supported_yet | Групповые чаты пока не поддерживаются | Топтук чаттар азырынча колдоого алынбайт |
| errors.busy | Сервер занят, попробуйте чуть позже | Сервер бош эмес, бираз кийин кайра аракет кылыңыз |
| errors.bad_alias | Недопустимый адрес ссылки | Шилтеменин дареги жараксыз |
| awards.chatterbox.title | Болтун | Кеп чаар |
| awards.night_owl.title | Сова | Үкү |
| awards.laugh_maker.title | Комик | Тамашакөй |
| awards.voice_king.title | Король голосовых | Үн сүйгүч |
| awards.reply_master.title | Мастер ответов | Жооп устасы |
| awards.sweetheart.title | Душа нараспашку | Мээримдүү |
| awards.caller.title | Звонарь | Чалгыч |
| common.cancel | Отмена | Жокко чыгаруу |
| auth.signIn | Войти через Google | Google аркылуу кирүү |
| auth.noClientId | Не задан VITE_GOOGLE_CLIENT_ID | VITE_GOOGLE_CLIENT_ID коюлган эмес |
| auth.signInFailed | Не удалось войти. Попробуйте ещё раз. | Кирүү мүмкүн болгон жок. Кайра аракет кылыңыз. |
| auth.deleteAccount | Удалить аккаунт | Аккаунтту өчүрүү |
| auth.deleteTitle | Удалить аккаунт? | Аккаунтту өчүрөсүзбү? |
| auth.deleteBody | Все ваши отчёты и данные будут удалены безвозвратно. | Бардык отчётторуңуз жана маалыматтарыңыз биротоло өчүрүлөт. |
| auth.deleteConfirm | Удалить навсегда | Биротоло өчүрүү |
| landing.stats.words | слов-«заразок» | жуккан сөздөр |
| landing.privacy.noAi | Никакого ИИ: считает обычный алгоритм, текст никуда не отправляется. | ЖИсиз: кадимки алгоритм санайт, текстиңиз эч кайда жөнөтүлбөйт. |
| landing.privacy.aggregates | Мы храним только агрегаты… | Биз агрегаттарды гана сактайбыз: сандарды жана графиктерди, билдирүүлөрдү эмес. |
| landing.steps.4.title | Снимите галочки с медиа, формат JSON | Медиадан белгини алып, JSON тандаңыз |
| landing.howtoTitle | Как сделать экспорт | Экспортту кантип жасоо керек |
| upload.hint | Загрузите JSON-файл экспорта одного чата из Telegram Desktop (без медиа). | Telegram Desktop'тогу бир чаттын JSON экспортун жүктөңүз (медиасыз). |
| upload.drop | Перетащите файл result.json сюда | result.json файлын ушул жерге таштаңыз |
| processing.hint | Большие файлы могут обрабатываться до нескольких минут. Можно закрыть вкладку и вернуться позже. | Чоң файлдар бир нече мүнөткө чейин иштетилиши мүмкүн. Өтмөктү жаап, кийин кайтсаңыз болот. |
| processing.stages.* | Читаем файл / Считаем сообщения / Разбираем слова / Строим графики | Файл окулууда / Билдирүүлөр саналууда / Сөздөр талдануда / Графиктер түзүлүүдө |
| reports.open | Открыть | Ачуу |
| reports.noDone | Нет готовой версии | Даяр версия жок |
| reports.period | Период: {{from}} — {{to}} | Мезгил: {{from}} — {{to}} |
| reports.uploaded | Загружено {{date}} | Жүктөлгөн күнү: {{date}} |
| reports.messages_other | {{n}} сообщения | {{n}} билдирүү |
| reports.versions_other | {{count}} версии | {{count}} версия |
| reports.showVersions | Показать версии | Версияларды көрсөтүү |
| reports.rename | Переименовать | Атын өзгөртүү |
| reports.deleteVersionBody | Версия отчёта будет удалена без возможности восстановления. Если это последняя версия, чат тоже исчезнет. | Отчеттун версиясы биротоло өчүрүлөт. Эгер бул акыркы версия болсо, чат да жок болот. |
| reports.deleteChatBody | Чат и все его версии отчётов будут удалены без возможности восстановления. | Чат жана анын бардык отчет версиялары биротоло өчүрүлөт. |
| reports.emptyText | Загрузите экспорт переписки, и здесь появится ваш первый отчёт. | Жазышуунун экспортун жүктөңүз, биринчи отчетуңуз ушул жерде пайда болот. |
| reports.emptyCta | Загрузить переписку | Жазышууну жүктөө |
| reports.failed | Ошибка | Ката |
| reports.inProgress | Обрабатывается | Иштетилүүдө |
| errors.bad_title | Название должно быть от 1 до 200 символов | Аталышы 1–200 белгиден турушу керек |
| report.radar.speed | Скорость | Ылдамдык |
| report.activity.chronotype | Хронотип | Хронотип |
| report.activity.lark | Жаворонок | Жаворонок |
| report.initiative.doubleHint | Второе сообщение подряд, не дождавшись ответа | Жооп күтпөстөн улам-улам экинчи билдирүү |
| report.response.ignore | Самый долгий игнор | Эң узак көз жаздымда калтыруу |
| report.response.p90 | 90-й процентиль | 90-процентиль |
| report.activity.streak | Самая длинная серия | Эң узак катар |
| report.stats.contagious | «Заразных» слов | «Жугуштуу» сөздөр |
| report.demoBanner | Это пример отчёта на выдуманных данных | Бул ойдон чыгарылган маалыматтагы үлгү отчёт |
| report.duration.s | {{n}} с | {{n}} сек |
| report.duration.min | {{n}} мин | {{n}} мүн |
| report.sections.contagious.title | Заразные слова | Жугуштуу сөздөр |
| report.sections.emojiLaughter.title | Эмодзи и смех | Эмодзи жана күлкү |
| report.sections.affection.title | Нежность и стиль | Назиктик жана стиль |
| report.sections.reactions.title | Реакции и реплаи | Реакциялар жана жооптор |
| report.sections.dynamics.title | Динамика | Динамика |
| report.sections.records.title | Рекорды | Рекорддор |
| report.sections.awards.title | Награды | Сыйлыктар |
| report.words.top | Топ слов | Эң көп колдонулган сөздөр |
| report.words.showMore | Показать до 50 | 50гө чейин көрсөтүү |
| report.words.showLess | Свернуть до 15 | 15ке кыскартуу |
| report.words.times | {{n}} раз | {{n}} жолу |
| report.words.unique | Только мои слова | Менин гана сөздөрүм |
| report.words.uniqueHint | Слова, которые не говорит собеседник | Маектеш эч качан айтпаган сөздөр |
| report.words.vocabulary | Словарный запас | Сөз байлыгы |
| report.words.vocabularyHint | разных слов | ар түрдүү сөз |
| report.words.phrases | Любимые фразы | Сүйүктүү сөз айкаштары |
| report.words.questions | Вопросов задано | Берилген суроолор |
| report.words.profanity | Крепкие выражения | Кескин сөздөр |
| report.words.profanityHint | Счётчик скрыт, чтобы не смущать | Демейки боюнча жашырылган |
| report.words.profanityShow | Показать | Көрсөтүү |
| report.words.profanityHide | Скрыть | Жашыруу |
| report.words.wordTime | Слово во времени | Убакыт боюнча сөз |
| report.words.wordPick | Слово | Сөз |
| report.words.cloudFor | Слова-визитки: {{name}} | Өзгөчө сөздөр: {{name}} |
| report.words.empty | Пока нет данных | Азырынча маалымат жок |
| report.contagious.empty | Заразных слов не нашлось — вы говорите каждый по-своему | Жугуштуу сөздөр табылган жок — ар бириңер өзүңчө сүйлөйсүңөр |
| report.contagious.arrow | {{origin}} → {{adopter}} | {{origin}} → {{adopter}} |
| report.contagious.firstUse | Первым сказал(а) {{date}} | Биринчи айткан күнү {{date}} |
| report.contagious.adopted | подхватил(а) {{date}} | кабыл алган күнү {{date}} |
| report.contagious.before | до: {{n}} | чейин: {{n}} |
| report.contagious.after | после: {{n}} | кийин: {{n}} |
| report.contagious.hint | Слово пришло от одного и прижилось у другого | Бирөөдөн чыгып, экинчисинде уланган сөз |
| report.emoji.top | Любимые эмодзи | Сүйүктүү эмодзилер |
| report.emoji.total | Всего эмодзи | Бардыгы эмодзи |
| report.emoji.laughChart | Кто смеётся и кто смешит | Ким күлөт жана ким күлдүрөт |
| report.emoji.laughs | Смеётся | Күлөт |
| report.emoji.madeLaugh | Смешит | Күлдүрөт |
| report.emoji.empty | Эмодзи не нашлось | Эмодзи табылган жок |
| report.affection.cards | Тёплые слова | Жылуу сөздөр |
| report.affection.love | Люблю | Сүйөм |
| report.affection.miss | Скучаю | Сагындым |
| report.affection.thanks | Спасибо | Рахмат |
| report.affection.sorry | Прости | Кечир |
| report.affection.tender | Нежные обращения | Назик сөздөр |
| report.affection.firstLove | Первое «люблю» | Биринчи «сүйөм» |
| report.affection.noFirstLove | ещё не было | азырынча жок |
| report.affection.style | Стиль письма | Жазуу стили |
| report.affection.exclaim | Восклицания | Илептер |
| report.affection.ellipsis | Многоточия | Көп чекиттер |
| report.affection.brackets | Скобки | Жаакчалар |
| report.affection.edited | Правки | Оңдоолор |
| report.media.grid | Что вы отправляете | Эмнени жөнөтөсүңөр |
| report.media.photos | Фото | Сүрөттөр |
| report.media.videos | Видео | Видеолор |
| report.media.files | Файлы | Файлдар |
| report.media.locations | Локации | Жайгашуулар |
| report.media.polls | Опросы | Сурамжылоолор |
| report.media.stickers | Стикеры | Стикерлер |
| report.media.links | Ссылки | Шилтемелер |
| report.media.forwarded | Пересланные | Багытталган |
| report.media.voice | Голосовые | Үн билдирүүлөрү |
| report.media.videoNotes | Кружки | Тегерек видеолор |
| report.media.countDuration | {{num}} · {{duration}} | {{count}} · {{duration}} |
| report.media.topStickers | Топ стикеров | Эң көп стикерлер |
| report.media.domains | Топ сайтов | Эң көп сайттар |
| report.media.sources | Откуда пересылают | Кайдан багытташат |
| report.media.empty | Нет данных | Маалымат жок |
| report.calls.empty | Звонков не было | Чалуулар болгон жок |
| report.calls.total | Всего звонков | Бардык чалуулар |
| report.calls.totalDuration | Общая длительность | Жалпы узактыгы |
| report.calls.avg | Средний звонок | Орточо чалуу |
| report.calls.longest | Самый долгий | Эң узак чалуу |
| report.calls.outcomes | Чем заканчивались звонки | Чалуулар кантип аяктады |
| report.calls.completed | Состоялись | Болду |
| report.calls.missed | Пропущены | Жооп берилген жок |
| report.calls.busy | Занято | Бош эмес |
| report.calls.monthly | Звонки по месяцам | Айлар боюнча чалуулар |
| report.calls.initiated | Кто звонит | Ким чалат |
| report.reactions.chart | Реакции: поставлено и получено | Реакциялар: коюлган жана алынган |
| report.reactions.given | Поставил(а) | Койгон |
| report.reactions.received | Получил(а) | Алган |
| report.reactions.top | Любимые реакции | Сүйүктүү реакциялар |
| report.reactions.empty | Реакций не было | Реакциялар болгон жок |
| report.reactions.repliesChart | Реплаи: отправлено и получено | Жооптор: жөнөтүлгөн жана алынган |
| report.reactions.repliesMade | Ответил(а) репликой | Жооп жазган |
| report.reactions.repliesReceived | Получил(а) реплаев | Жооп алган |
| report.reactions.thread | Самая длинная ветка | Эң узун жооп чынжыры |
| report.reactions.threadValue | {{n}} сообщ. | {{n}} билд. |
| report.dynamics.balance | Баланс по месяцам | Айлар боюнча баланс |
| report.dynamics.response | Скорость ответа по месяцам | Айлар боюнча жооп ылдамдыгы |
| report.dynamics.responseUnit | мин | мүн |
| report.dynamics.pauses | Паузы в переписке | Баарлашуудагы тыныгуулар |
| report.dynamics.pause | {{days}} дн. тишины, вернулся(-ась) {{name}} | {{days}} күн унчукпоо, {{name}} кайтып келди |
| report.dynamics.noPauses | Длинных пауз не было | Узак тыныгуулар болгон жок |
| report.dynamics.first | Первое сообщение | Биринчи билдирүү |
| report.records.session | Самый длинный разговор | Эң узак сүйлөшүү |
| report.records.sessionValue | {{n}} сообщ. | {{n}} билд. |
| report.records.sessionHint | {{duration}}, начало {{date}} | {{duration}}, башталышы {{date}} |
| report.records.message | Самое длинное сообщение | Эң узун билдирүү |
| report.records.messageValue | {{n}} слов | {{n}} сөз |
| report.records.peak | Самый плотный час | Эң тыгыз саат |
| report.records.peakValue | {{n}} сообщ. | {{n}} билд. |
| report.records.peakHint | {{date}}, {{time}} | {{date}}, {{time}} |
| report.awards.tie | Ничья | Тең чыгышты |
| report.awards.empty | Наград пока нет | Азырынча сыйлыктар жок |

| share.enabled | Ссылка включена | Шилтеме иштетилген |
| share.url | Ссылка на отчёт | Отчеттун шилтемеси |
| share.copy | Копировать | Көчүрүү |
| share.copied | Скопировано | Көчүрүлдү |
| share.showAs | Показывать как | Ушундай көрсөтүү |
| share.hideName | Скрыть имя | Атын жашыруу |
| share.save | Сохранить | Сактоо |
| share.saved | Сохранено | Сакталды |
| share.saving | Сохраняем… | Сакталууда… |
| share.consent | Второй участник не давал согласия — подумайте, прежде чем делиться | Экинчи катышуучу макул болгон жок — бөлүшөрдөн мурун ойлонуп алыңыз |
| share.tokenAfterSave | Ссылка появится после сохранения | Шилтеме сактагандан кийин пайда болот |
| share.link_disabled | Ссылка отключена или не существует | Шилтеме өчүрүлгөн же жок |
| share.cta | Проанализируй свою переписку | Өз жазышууңузду талдаңыз |
| share.downloadSummary | Скачать картинку итога | Жыйынтык сүрөтүн жүктөө |
| share.downloadAward | Скачать | Жүктөө |
| share.exporting | Готовим картинку… | Сүрөт даярдалууда… |
| share.slogan | Отпечаток вашей переписки | Жазышуунун изи |
| share.aliasInvalid | Имя должно быть от 1 до 40 символов | Аты 1–40 белгиден турушу керек |
| errors.bad_request | Некорректный запрос | Туура эмес сурамжылоо |
| report.notFound | Отчёт не найден или удалён | Отчёт табылган жок же өчүрүлгөн |
| common.appTitle | Chatprint — отпечаток вашей переписки | Chatprint — жазышуунун изи |
| report.openProgress | Отчёт обрабатывается — открыть ход обработки | Отчёт иштелип жатат — жүрүшүн көрүү |
