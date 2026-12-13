// The crowd's words: what the walker says to a phone user, what comes back,
// and what people say to their phones and to whoever walks into them. Words
// only; who says which and when is in street/retort.ts, street/scrollPhone.ts
// and street/outcry.ts.

export const CROWD = {
  /** what the walker tells someone glued to their phone */
  remark: 'Stop scrolling your phone!',
  /** what someone robbed of their phone says, in any language */
  cry: '!!',
  // The four answers to the remark. Said in turn over the person's head; each
  // list is one way of saying it. Shenzhen answers in both languages.
  replies: {
    anger: [['Mind your own business!'], ['关你什么事？'], ['Who asked you?!'], ['神经病啊！']],
    ignore: [[]],
    chat: [
      ['Hahaha okay, fair', 'Where are you headed?', 'Try the noodles behind 赛格, honestly'],
      ['哈哈哈 你说得对', '你也来逛华强北？', '三楼的手机壳很便宜'],
      ['lol busted', 'You here for parts too?', 'Everything is cheaper on the fourth floor'],
    ],
    stare: [['…'], ['……'], ['?']],
  } satisfies Record<string, string[][]>,
  // Said to the phone, out loud, by someone chronically online. Shenzhen scrolls in both.
  reactions: [
    'lol',
    'hahahah',
    'xd',
    'LMAOOO',
    'bruh',
    'no way',
    'real',
    'ong',
    'iykyk',
    'not the cat 😭',
    '哈哈哈哈哈',
    '笑死',
    'xswl',
    '绝了',
    '666',
    'yyds',
  ],
  // After walking into someone, eyes off the screen for once.
  apologies: ['oh— sorry', 'my bad', '不好意思', '哎呀', 'sorry sorry'],
  // What someone the walker walks into says. Startled, not yet cross: the angry lines are the replies.
  outcries: ['哎呀！', '哎哟', '看路啊', '小心点！', '喂！', '干嘛呀'],
}
