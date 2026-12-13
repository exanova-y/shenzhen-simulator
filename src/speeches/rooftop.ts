// What is said on the roofs: executives' small talk and phone calls, and the
// guards' calls. Words only; who talks when is in street/watercooler.ts and
// street/vigil.ts.

export const EXECUTIVES = {
  openers: [
    ['Living the dream?', 'Just about. Busy week?'],
    ['Hey! Just landed?', 'Literally. That wind, though.'],
    ['吃了吗？', '还没呢，等会儿去食堂。'],
    ['Long time no see!', 'I know! We keep missing each other.'],
    ['辛苦了！', '哪里哪里，你也辛苦了。'],
  ] as [string, string][],
  // Watercooler topics: a question, an answer, and a reply.
  topics: [
    ["Can't wait for the weekend.", 'Any plans?', 'Sleeping. Then dim sum.'],
    ['Did you see the numbers this quarter?', "Let's take that offline.", 'Fair. Very fair.'],
    [
      'The new coffee machine on 30 is broken again.',
      'Per my last email: bring a flask.',
      'Ha. Noted.',
    ],
    ['Typhoon signal tomorrow, apparently.', 'Work from home?', 'Work from home.'],
    ['Have you tried the canteen hotpot?', 'Every Thursday.', 'Same. Thursdays are sacred.'],
    ['Is it Friday yet?', 'Feels like Monday.', 'It is Wednesday.'],
    ['That boat on the lake is full of GPUs.', 'The more you buy, the more you save.', 'Stop.'],
    ['Team offsite next month?', "Let's circle back on that.", 'So, no.'],
    ['The metro was packed again.', "That's why I zipline.", 'Fair point.'],
  ],
  // Opened by the second speaker, the one who was walked over to.
  closers: [
    ['Thanks for coming by!', 'Of course. Swing by the office sometime!'],
    ['Anyway, back to it.', 'Same time next week?'],
    ['改天来我办公室坐坐！', '好啊，周末愉快！'],
    ['Let me know if you need anything.', 'Thanks, you too!'],
  ] as [string, string][],
  // One side of a call: the caller talks, pauses to listen, talks again.
  calls: [
    [
      'Hey, can you hear me? I’m on the roof.',
      'Sorry, the wind. Say again?',
      'Great. Let’s circle back after lunch.',
    ],
    ['喂？听得到吗？', '我刚到楼顶。', '好的，等会儿见。'],
    ['Just touching base.', 'Can we push it to Monday?', 'Perfect. Can’t wait for the weekend.'],
    ['Hi! Just landed. Literally.', 'No, the zipline.', 'I’ll swing by your desk in five.'],
    ['Quick one: did you get my email?', 'The one with the deck.', 'Thanks for jumping on this!'],
  ],
}

export const GUARDS = {
  // One side of a guard's call: the boss, home, a delivery. Pauses between lines are the far end.
  calls: [
    ['队长，楼顶一切正常。', '没人，就几个收破烂的。', '好，收到。'],
    ['妈，我挺好的。', '深圳热死了。', '过年肯定回去。'],
    ['外卖到了吗？', '放门卫室就行。', '好嘞，谢谢。'],
    ['Hello? Delivery?', 'The roof. No, the ROOF.', 'Leave it with the guard downstairs.'],
    ['喂？刚才有人从楼顶滑下去了。', '对，滑索。', '不归我们管吧？'],
  ],
}
