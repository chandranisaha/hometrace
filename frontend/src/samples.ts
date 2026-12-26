import type { Extraction, Idea } from './types'

// Three stories we wrote ourselves, with their clues saved in advance.
// They keep the app usable if the AI service is down. They are not part of our test results.

export type Sample = { label: string; language: string; story: string; saved: Extraction & { ideas: Idea[] } }

const inState = (state: string, names: string[]): Idea[] => names.map((name) => ({ name, state }))

export const SAMPLES: Sample[] = [
  {
    label: 'The paper factory',
    language: 'English',
    story:
      'My father worked in the paper factory. It had a tall chimney and I could see the smoke from our door. ' +
      'People called the place Nepa something. There was a railway station, and a river where we were not allowed to go alone. ' +
      'Once we went to a big town called Kandva by train, I think it took about one hour. ' +
      'My mother made jowar rotis and I had a little sister.',
    saved: {
      clues: [
        { id: 'c1', type: 'landmark', value: 'chimney', certainty: 'sure', quote: 'It had a tall chimney' },
        { id: 'c2', type: 'name', value: 'Nepa', role: 'home', kind: 'unknown', certainty: 'unsure', quote: 'People called the place Nepa something' },
        { id: 'c3', type: 'landmark', value: 'station', certainty: 'sure', quote: 'There was a railway station' },
        { id: 'c4', type: 'landmark', value: 'river', certainty: 'sure', quote: 'a river where we were not allowed to go alone' },
        { id: 'c5', type: 'name', value: 'Kandva', role: 'other_place', kind: 'town', certainty: 'sure', quote: 'a big town called Kandva' },
        { id: 'c6', type: 'travel', mode: 'train', hours: 1, from_clue: 'c5', certainty: 'unsure', quote: 'by train, I think it took about one hour' },
        { id: 'c7', type: 'note', value: 'Father worked in a paper factory', certainty: 'sure', quote: 'My father worked in the paper factory' },
        { id: 'c8', type: 'note', value: 'Mother made jowar rotis. Had a little sister.', certainty: 'sure', quote: 'My mother made jowar rotis and I had a little sister' },
      ],
      follow_up: 'What else do you remember seeing from your door?',
      ideas: [
        ...inState('Madhya Pradesh', ['Nepanagar', 'Khandwa', 'Burhanpur', 'Betul', 'Itarsi', 'Indore']),
        ...inState('Maharashtra', ['Akola', 'Amravati', 'Jalgaon', 'Nashik']),
      ],
    },
  },
  {
    label: 'बड़ा झरना',
    language: 'हिंदी',
    story:
      'हमारे गाँव का नाम शायद बेरा घाट था। पास में बहुत बड़ा झरना था, उसकी आवाज़ रात में भी आती थी। ' +
      'नदी के किनारे सफ़ेद पत्थर थे और पहाड़ी पर एक मंदिर था। ' +
      'पिताजी बस से जब्बलपुर जाते थे, एक घंटा लगता था। मेरे चाचा पत्थर की मूर्तियाँ बनाते थे।',
    saved: {
      clues: [
        { id: 'c1', type: 'name', value: 'Bera Ghat', role: 'home', kind: 'village', certainty: 'unsure', quote: 'हमारे गाँव का नाम शायद बेरा घाट था' },
        { id: 'c2', type: 'landmark', value: 'waterfall', certainty: 'sure', quote: 'पास में बहुत बड़ा झरना था' },
        { id: 'c3', type: 'landmark', value: 'river', certainty: 'sure', quote: 'नदी के किनारे सफ़ेद पत्थर थे' },
        { id: 'c4', type: 'landmark', value: 'temple', certainty: 'sure', quote: 'पहाड़ी पर एक मंदिर था' },
        { id: 'c5', type: 'name', value: 'Jabbalpur', role: 'other_place', kind: 'unknown', certainty: 'sure', quote: 'बस से जब्बलपुर जाते थे' },
        { id: 'c6', type: 'travel', mode: 'bus', hours: 1, from_clue: 'c5', certainty: 'sure', quote: 'एक घंटा लगता था' },
        { id: 'c7', type: 'note', value: 'Uncle carved stone statues', certainty: 'sure', quote: 'मेरे चाचा पत्थर की मूर्तियाँ बनाते थे' },
      ],
      follow_up: 'घर के आसपास आपको और क्या-क्या याद है?',
      ideas: [
        ...inState('Madhya Pradesh', ['Bera Ghat', 'Jabalpur', 'भेड़ाघाट', 'Marble Rocks', 'Shahpura', 'Panagar', 'Sihora', 'Patan', 'Narmadapuram', 'Mandla']),
      ],
    },
  },
  {
    label: 'Pahadon ke beech station',
    language: 'Hinglish',
    story:
      'Station ke bilkul paas ghar tha, train ki awaaz se neend khulti thi. Chaaron taraf pahad the aur baarish bahut hoti thi. ' +
      'Naam shayad Igatpudi jaisa kuch tha. Thodi door ek bada dam tha jahan hum Sunday ko jaate the. ' +
      'Nasik mein nani rehti thi, train se lagbhag ek ghanta. Maa vada pav ka thela lagati thi.',
    saved: {
      clues: [
        { id: 'c1', type: 'landmark', value: 'station', certainty: 'sure', quote: 'Station ke bilkul paas ghar tha' },
        { id: 'c2', type: 'landmark', value: 'hill', certainty: 'sure', quote: 'Chaaron taraf pahad the' },
        { id: 'c3', type: 'name', value: 'Igatpudi', role: 'home', kind: 'unknown', certainty: 'unsure', quote: 'Naam shayad Igatpudi jaisa kuch tha' },
        { id: 'c4', type: 'landmark', value: 'dam', certainty: 'sure', quote: 'Thodi door ek bada dam tha' },
        { id: 'c5', type: 'name', value: 'Nasik', role: 'other_place', kind: 'unknown', certainty: 'sure', quote: 'Nasik mein nani rehti thi' },
        { id: 'c6', type: 'travel', mode: 'train', hours: 1, from_clue: 'c5', certainty: 'unsure', quote: 'train se lagbhag ek ghanta' },
        { id: 'c7', type: 'note', value: 'It rained a lot', certainty: 'sure', quote: 'baarish bahut hoti thi' },
        { id: 'c8', type: 'note', value: 'Mother ran a vada pav cart', certainty: 'sure', quote: 'Maa vada pav ka thela lagati thi' },
      ],
      follow_up: 'Ghar ke aas-paas aapko aur kya-kya yaad hai?',
      ideas: [
        ...inState('Maharashtra', ['Igatpuri', 'Nashik', 'Trimbakeshwar', 'Kasara', 'Chandwad', 'Sinnar', 'Kalsubai', 'Bhandardara', 'Peint', 'Niphad']),
      ],
    },
  },
]
