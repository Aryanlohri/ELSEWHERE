// Corner Whisper: 160 curated short quotes (40 per mood) with a persisted
// Shuffle-Bag + least-recently-seen ordering so every 10-minute refresh serves
// an unseen quote for 26+ hours straight before repeating.

const QUOTE_INTERVAL_MS = 10 * 60 * 1000
const QUOTE_MOODS = ['all', 'saved', 'motivational', 'aspirational', 'inspirational', 'moving-on']
const MOOD_LABELS = {
  all: 'All moods',
  saved: 'Saved',
  motivational: 'Motivational',
  aspirational: 'Aspirational',
  inspirational: 'Inspirational',
  'moving-on': 'Moving On'
}

const DEFAULT_QUOTES = [
  // Motivational (40)
  {id:'m01', mood:'motivational', text:'Begin quietly. Momentum doesn’t ask for applause.'},
  {id:'m02', mood:'motivational', text:'One honest hour today beats a hundred perfect plans tomorrow.'},
  {id:'m03', mood:'motivational', text:'You don’t need a new mood to take the next step.'},
  {id:'m04', mood:'motivational', text:'Small, steady effort looks invisible right until it changes everything.'},
  {id:'m05', mood:'motivational', text:'Start before you feel ready; clarity follows motion.'},
  {id:'m06', mood:'motivational', text:'Protect your mornings and the rest of the day softens.'},
  {id:'m07', mood:'motivational', text:'Consistency is how ordinary nights build extraordinary work.'},
  {id:'m08', mood:'motivational', text:'Do the plain thing well, and do it again tomorrow.'},
  {id:'m09', mood:'motivational', text:'Energy returns the moment you stop negotiating with the start.'},
  {id:'m10', mood:'motivational', text:'Show up tired if you must. Just keep the promise.'},
  {id:'m11', mood:'motivational', text:'Slow progress is still leaving yesterday behind.'},
  {id:'m12', mood:'motivational', text:'Nothing wasted happens when you give something your full attention.'},
  {id:'m13', mood:'motivational', text:'Discipline feels heavy for a week and like peace for a year.'},
  {id:'m14', mood:'motivational', text:'Let tonight’s effort make tomorrow’s version of you breathe easier.'},
  {id:'m15', mood:'motivational', text:'Focus is just choosing what deserves your silence.'},
  {id:'m16', mood:'motivational', text:'Keep going gently. Force burns out; rhythm endures.'},
  {id:'m17', mood:'motivational', text:'A single finished page outweighs ten imagined books.'},
  {id:'m18', mood:'motivational', text:'Trade perfection for presence, and watch the work arrive.'},
  {id:'m19', mood:'motivational', text:'You only ever have to win the hour you’re sitting in.'},
  {id:'m20', mood:'motivational', text:'Courage rarely roars; most days it simply opens the desk lamp.'},
  {id:'m21', mood:'motivational', text:'Momentum is built in private long before it looks lucky in public.'},
  {id:'m22', mood:'motivational', text:'Action cures more anxiety than a thousand rehearsals ever will.'},
  {id:'m23', mood:'motivational', text:'Shrink the task until starting feels effortless, then begin.'},
  {id:'m24', mood:'motivational', text:'Keep promises to yourself as seriously as promises to others.'},
  {id:'m25', mood:'motivational', text:'Your future doesn’t need a breakthrough tonight; it needs repetition.'},
  {id:'m26', mood:'motivational', text:'Leave the phone in the other room and meet your own mind.'},
  {id:'m27', mood:'motivational', text:'Hard work done calmly lasts twice as long.'},
  {id:'m28', mood:'motivational', text:'Confidence arrives as a receipt for things you already finished.'},
  {id:'m29', mood:'motivational', text:'Done poorly once becomes done well ten tries later.'},
  {id:'m30', mood:'motivational', text:'Distraction steals years quietly; reclaim the next twenty-five minutes.'},
  {id:'m31', mood:'motivational', text:'Stop asking if it’s perfect. Ask if it’s honest and moving.'},
  {id:'m32', mood:'motivational', text:'Even twenty quiet minutes beats zero waiting for a free weekend.'},
  {id:'m33', mood:'motivational', text:'Treat attention like the rarest currency you own.'},
  {id:'m34', mood:'motivational', text:'One brave rep changes the ceiling you thought you had.'},
  {id:'m35', mood:'motivational', text:'Direction beats speed every single time.'},
  {id:'m36', mood:'motivational', text:'When doubt gets loud, let your hands keep working.'},
  {id:'m37', mood:'motivational', text:'Build habits that carry you on the days motivation stays asleep.'},
  {id:'m38', mood:'motivational', text:'The version of you waiting on the other side is cheering right now.'},
  {id:'m39', mood:'motivational', text:'Finish what you open; calm grows from closed loops.'},
  {id:'m40', mood:'motivational', text:'Make today a small brick your future self can stand on.'},

  // Aspirational (40)
  {id:'a01', mood:'aspirational', text:'Build the life you stop wanting to escape from.'},
  {id:'a02', mood:'aspirational', text:'Become someone your past self would feel safe with.'},
  {id:'a03', mood:'aspirational', text:'Aim for depth over noise, and peace over applause.'},
  {id:'a04', mood:'aspirational', text:'Grow into rooms you once thought were locked to you.'},
  {id:'a05', mood:'aspirational', text:'Let your standards stay kind, yet quietly unmistakable.'},
  {id:'a06', mood:'aspirational', text:'Design your days around who you are becoming, not who you feared being.'},
  {id:'a07', mood:'aspirational', text:'You were not meant to shrink just to fit old expectations.'},
  {id:'a08', mood:'aspirational', text:'Chase craft so deeply that rushing stops making sense.'},
  {id:'a09', mood:'aspirational', text:'Dream big enough to scare you, work calm enough to reach it.'},
  {id:'a10', mood:'aspirational', text:'Keep your world small enough to care for and wide enough to wonder.'},
  {id:'a11', mood:'aspirational', text:'Your quietest ambitions are usually the truest ones.'},
  {id:'a12', mood:'aspirational', text:'Leave behind work that still feels honest ten winters from now.'},
  {id:'a13', mood:'aspirational', text:'Make curiosity stronger than the fear of looking new.'},
  {id:'a14', mood:'aspirational', text:'Live with enough margin to notice the sky changing color.'},
  {id:'a15', mood:'aspirational', text:'Elevate the ordinary until even routine feels like ritual.'},
  {id:'a16', mood:'aspirational', text:'Don’t merely survive your seasons—sculpt them.'},
  {id:'a17', mood:'aspirational', text:'Keep collecting skills, stories, and reasons to stay curious.'},
  {id:'a18', mood:'aspirational', text:'Become unmistakable by staying stubbornly yourself.'},
  {id:'a19', mood:'aspirational', text:'A bigger life begins with refusing smaller excuses.'},
  {id:'a20', mood:'aspirational', text:'Every quiet night of practice is a ticket to somewhere further.'},
  {id:'a21', mood:'aspirational', text:'Learn the craft well enough to make hard things feel effortless.'},
  {id:'a22', mood:'aspirational', text:'Seek environments where your curiosity is treated like oxygen.'},
  {id:'a23', mood:'aspirational', text:'Measure wealth in unhurried mornings and work you’re proud to sign.'},
  {id:'a24', mood:'aspirational', text:'Walk toward the places that make you want to learn a new language.'},
  {id:'a25', mood:'aspirational', text:'Raise the bar softly, without rushing the climb.'},
  {id:'a26', mood:'aspirational', text:'Keep your taste sharper than the algorithms around you.'},
  {id:'a27', mood:'aspirational', text:'Don’t settle for impressive; aim for unforgettable and true.'},
  {id:'a28', mood:'aspirational', text:'Build a mind that feels good to live inside on rainy Sundays.'},
  {id:'a29', mood:'aspirational', text:'Speak less about where you’re going; let the trajectory answer.'},
  {id:'a30', mood:'aspirational', text:'Trade borrowed goals for ones that actually wake you up.'},
  {id:'a31', mood:'aspirational', text:'Turn patience into a competitive advantage.'},
  {id:'a32', mood:'aspirational', text:'Aim to leave every room calmer and braver than you found it.'},
  {id:'a33', mood:'aspirational', text:'Outwork your old self gently, never someone else loudly.'},
  {id:'a34', mood:'aspirational', text:'Write down the wildest ordinary life you can imagine, then build it.'},
  {id:'a35', mood:'aspirational', text:'Stay a beginner on purpose—that’s where wonder still lives.'},
  {id:'a36', mood:'aspirational', text:'Create things that quietly make strangers feel less alone.'},
  {id:'a37', mood:'aspirational', text:'Master the boring foundations until freedom becomes easy.'},
  {id:'a38', mood:'aspirational', text:'Let your work whisper confidence before you ever enter the room.'},
  {id:'a39', mood:'aspirational', text:'Choose the long path with the better view.'},
  {id:'a40', mood:'aspirational', text:'Your standard of living rises the moment your standard of focus does.'},

  // Inspirational (40)
  {id:'i01', mood:'inspirational', text:'Even slow rain carves new channels through stone.'},
  {id:'i02', mood:'inspirational', text:'Small light still breaks the longest dark.'},
  {id:'i03', mood:'inspirational', text:'Some seasons look empty only because the roots are busy.'},
  {id:'i04', mood:'inspirational', text:'Rest is part of the melody, not a mistake in the song.'},
  {id:'i05', mood:'inspirational', text:'The skyline you admire was lit one window at a time.'},
  {id:'i06', mood:'inspirational', text:'Still water reflects the sky clearest after the wind drops.'},
  {id:'i07', mood:'inspirational', text:'You are further along than the tired voice in your head admits.'},
  {id:'i08', mood:'inspirational', text:'There are whole cities you haven’t heard yet waiting in the dark.'},
  {id:'i09', mood:'inspirational', text:'What feels fragile today is often what teaches you steadiness.'},
  {id:'i10', mood:'inspirational', text:'Every master was once a stranger staring at a blank page.'},
  {id:'i11', mood:'inspirational', text:'The dusk never asks permission to turn violet.'},
  {id:'i12', mood:'inspirational', text:'Gentle hearts survive far longer than hardened ones.'},
  {id:'i13', mood:'inspirational', text:'Notice how often the things you worried about softened on their own.'},
  {id:'i14', mood:'inspirational', text:'Late trains still reach the harbour.'},
  {id:'i15', mood:'inspirational', text:'You don’t have to carry the entire horizon in one breath.'},
  {id:'i16', mood:'inspirational', text:'A quiet miracle is happening every time you try again.'},
  {id:'i17', mood:'inspirational', text:'Warmth travels further than volume ever will.'},
  {id:'i18', mood:'inspirational', text:'The night is not closing in; it is making room for morning.'},
  {id:'i19', mood:'inspirational', text:'Wonder is still waiting on the most familiar street.'},
  {id:'i20', mood:'inspirational', text:'Keep a little softness; it’s how the good stuff finds you.'},
  {id:'i21', mood:'inspirational', text:'Even clouds that hide the moon are lit from above.'},
  {id:'i22', mood:'inspirational', text:'Your best days have not all already happened.'},
  {id:'i23', mood:'inspirational', text:'Somewhere across the world, someone is watching the same stars breathe.'},
  {id:'i24', mood:'inspirational', text:'You survived every quiet storm you once thought would end you.'},
  {id:'i25', mood:'inspirational', text:'Magic often hides inside five spare minutes and a good song.'},
  {id:'i26', mood:'inspirational', text:'Kindness toward yourself is not laziness; it is fuel.'},
  {id:'i27', mood:'inspirational', text:'Let beauty interrupt the rush whenever it offers to.'},
  {id:'i28', mood:'inspirational', text:'The tide returns without needing to prove a point.'},
  {id:'i29', mood:'inspirational', text:'Even a single lantern can make an alley feel like home.'},
  {id:'i30', mood:'inspirational', text:'Growth rarely feels glamorous while it is actually happening.'},
  {id:'i31', mood:'inspirational', text:'Someone out there will love the exact things you used to hide.'},
  {id:'i32', mood:'inspirational', text:'Stillness is not standing still; it is letting clarity catch up.'},
  {id:'i33', mood:'inspirational', text:'Every ending quietly hands you a cleaner sheet of paper.'},
  {id:'i34', mood:'inspirational', text:'Music reaches the places explanations never quite touch.'},
  {id:'i35', mood:'inspirational', text:'You are allowed to take your time blooming.'},
  {id:'i36', mood:'inspirational', text:'The road looks brightest just after the streetlamps switch on.'},
  {id:'i37', mood:'inspirational', text:'Hope is sometimes just keeping one warm lamp lit until dawn.'},
  {id:'i38', mood:'inspirational', text:'Soft days count just as much as heroic ones.'},
  {id:'i39', mood:'inspirational', text:'Gratitude turns an ordinary room into somewhere worth staying.'},
  {id:'i40', mood:'inspirational', text:'Stay open—your next favorite memory hasn’t happened yet.'},

  // Moving On (40)
  {id:'v01', mood:'moving-on', text:'You are allowed to outgrow who you had to be to survive.'},
  {id:'v02', mood:'moving-on', text:'Close the chapter gently. Not every ending needs an explanation.'},
  {id:'v03', mood:'moving-on', text:'Missing something doesn’t mean you belong back inside it.'},
  {id:'v04', mood:'moving-on', text:'Let go of the version of events that keeps asking you to wait.'},
  {id:'v05', mood:'moving-on', text:'Some doors shut quietly so your hands are finally free.'},
  {id:'v06', mood:'moving-on', text:'Forgive yourself for taking the long road home.'},
  {id:'v07', mood:'moving-on', text:'What stayed in the past isn’t proof that you failed—just that you lived.'},
  {id:'v08', mood:'moving-on', text:'Stop watering memories that stopped blooming seasons ago.'},
  {id:'v09', mood:'moving-on', text:'Peace begins the evening you stop re-reading old messages.'},
  {id:'v10', mood:'moving-on', text:'You can honor what it meant while still walking forward.'},
  {id:'v11', mood:'moving-on', text:'Not every unfinished conversation deserves another midnight.'},
  {id:'v12', mood:'moving-on', text:'Carry the lesson; leave the weight on the platform.'},
  {id:'v13', mood:'moving-on', text:'The quiet after leaving hurts first, and heals next.'},
  {id:'v14', mood:'moving-on', text:'Make space for people who feel like open windows, not locked rooms.'},
  {id:'v15', mood:'moving-on', text:'One day you’ll wake up and realize you haven’t looked back in weeks.'},
  {id:'v16', mood:'moving-on', text:'Your story doesn’t stop where someone else stopped reading.'},
  {id:'v17', mood:'moving-on', text:'Release the timeline you broke your heart trying to keep.'},
  {id:'v18', mood:'moving-on', text:'Starting over is not going back to zero—you bring everything you learned.'},
  {id:'v19', mood:'moving-on', text:'Let tomorrow arrive without yesterday’s heavy coat.'},
  {id:'v20', mood:'moving-on', text:'It’s okay to thank the season and step off the train.'},
  {id:'v21', mood:'moving-on', text:'Closure is often a decision you make quietly, not a gift someone sends.'},
  {id:'v22', mood:'moving-on', text:'Don’t shrink back into a room you already outgrew just because it’s warm.'},
  {id:'v23', mood:'moving-on', text:'Not everyone who starts the journey belongs at the destination.'},
  {id:'v24', mood:'moving-on', text:'Letting go is how you stop carrying two lives at once.'},
  {id:'v25', mood:'moving-on', text:'Heal enough that their name stops changing the weather inside you.'},
  {id:'v26', mood:'moving-on', text:'You don’t owe loyalty to who you were five mistakes ago.'},
  {id:'v27', mood:'moving-on', text:'The right pace forward is any pace that lets you breathe.'},
  {id:'v28', mood:'moving-on', text:'Some goodbyes are simply space clearing for who you’re becoming.'},
  {id:'v29', mood:'moving-on', text:'Stop rehearsing answers to arguments that are already over.'},
  {id:'v30', mood:'moving-on', text:'It is brave to love what happened and still refuse to live there.'},
  {id:'v31', mood:'moving-on', text:'You are not behind; you were just busy letting go of the wrong map.'},
  {id:'v32', mood:'moving-on', text:'Pack lighter for the next chapter—you’ll walk much further.'},
  {id:'v33', mood:'moving-on', text:'Accepting what won’t change is the first step toward what will.'},
  {id:'v34', mood:'moving-on', text:'Every heavy night eventually loses its hold on the morning.'},
  {id:'v35', mood:'moving-on', text:'Give yourself the same grace you’d hand a tired friend.'},
  {id:'v36', mood:'moving-on', text:'What’s meant for your peace will never ask you to abandon yourself.'},
  {id:'v37', mood:'moving-on', text:'Thank the old dream, then make room for a truer one.'},
  {id:'v38', mood:'moving-on', text:'Silence can feel lonely before it finally starts to feel like yours.'},
  {id:'v39', mood:'moving-on', text:'Walk forward until the rearview mirror shrinks to the right size.'},
  {id:'v40', mood:'moving-on', text:'New mornings don’t ask for yesterday’s permission.'}
]

function shuffleIds(ids, rng = Math.random) {
  const arr = ids.slice()
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    const tmp = arr[i]
    arr[i] = arr[j]
    arr[j] = tmp
  }
  return arr
}

function createQuotePool(customQuotes = [], mood = 'all', savedIds = []) {
  const merged = [...DEFAULT_QUOTES, ...customQuotes.filter(q => q && q.id && q.text)]
  if (mood === 'saved') {
    const set = new Set(savedIds || [])
    const saved = merged.filter(q => set.has(q.id))
    return saved.length ? saved : merged
  }
  if (!mood || mood === 'all') return merged
  const filtered = merged.filter(q => q.mood === mood)
  return filtered.length ? filtered : merged
}

function drawNextQuote(state, pool, rng = Math.random, now = Date.now()) {
  const validIds = new Set(pool.map(q => q.id))
  const byId = new Map(pool.map(q => [q.id, q]))
  const currentId = state?.currentId && validIds.has(state.currentId) ? state.currentId : null
  const seenAt = (state?.seenAt && typeof state.seenAt === 'object') ? {...state.seenAt} : {}
  let bag = Array.isArray(state?.bag) ? state.bag.filter(id => validIds.has(id) && id !== currentId) : []

  if (!bag.length) {
    // Shuffle then softly bucket by least-recently-seen so oldest unseen quotes surface first.
    const shuffled = shuffleIds(pool.map(q => q.id), rng)
    shuffled.sort((a, b) => (seenAt[a] || 0) - (seenAt[b] || 0))
    bag = shuffled
    if (currentId && bag.length > 1 && bag[0] === currentId) {
      const swapIdx = 1 + Math.floor(rng() * (bag.length - 1))
      const tmp = bag[0]
      bag[0] = bag[swapIdx]
      bag[swapIdx] = tmp
    }
  }

  const nextId = bag.shift()
  seenAt[nextId] = now
  return {
    quote: byId.get(nextId) || pool[0],
    state: {
      currentId: nextId,
      bag,
      seenAt,
      nextAt: now + QUOTE_INTERVAL_MS,
      mood: state?.mood || 'all'
    }
  }
}

if (typeof module !== 'undefined') {
  module.exports = {
    QUOTE_INTERVAL_MS,
    QUOTE_MOODS,
    MOOD_LABELS,
    DEFAULT_QUOTES,
    shuffleIds,
    createQuotePool,
    drawNextQuote
  }
}
