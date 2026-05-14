import { mkdirSync, readFileSync, rmSync, writeFileSync, cpSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const contentDir = join(root, 'src', 'content', 'master-pack')
const lessonsDir = join(contentDir, 'lessons')
const resourcesDir = join(contentDir, 'resources')

const concepts = JSON.parse(readFileSync(join(root, 'src', 'core', 'content', 'data', 'concepts.json'), 'utf-8'))
const competencies = JSON.parse(readFileSync(join(root, 'src', 'core', 'content', 'data', 'competencies.json'), 'utf-8'))
const blueprint = JSON.parse(readFileSync(join(root, 'src', 'core', 'content', 'data', 'curriculum-blueprint.json'), 'utf-8'))

const levelOrder = ['A2', 'B1', 'B2', 'C1', 'C2']
const trackOrder = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
const competencyById = new Map(competencies.map((item) => [item.id, item]))
const conceptById = new Map(concepts.map((item) => [item.id, item]))

const resourceCatalog = [
  { id: 'bc-a2-grammar', type: 'article', title: 'British Council A1-A2 Grammar', url: 'https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2', level: 'A2', concepts: ['grammar/a2'], source: 'British Council', description: 'A1-A2 grammar practice hub with guided explanations and exercises.', duration: 1200 },
  { id: 'bc-b1-b2-grammar', type: 'article', title: 'British Council B1-B2 Grammar', url: 'https://learnenglish.britishcouncil.org/free-resources/grammar/b1-b2', level: 'B1', concepts: ['grammar/b1', 'grammar/b2'], source: 'British Council', description: 'B1-B2 grammar reference and practice hub.', duration: 1200 },
  { id: 'bc-c1-grammar', type: 'article', title: 'British Council C1 Grammar', url: 'https://learnenglish.britishcouncil.org/free-resources/grammar/c1', level: 'C1', concepts: ['grammar/c1', 'grammar/c2'], source: 'British Council', description: 'Advanced grammar explanations and practice tasks.', duration: 1200 },
  { id: 'bc-present-simple', type: 'article', title: 'Present Simple | LearnEnglish', url: 'https://learnenglish.britishcouncil.org/grammar/english-grammar-reference/present-simple', level: 'A2', concepts: ['a2-present-simple'], source: 'British Council', description: 'Reference page on present simple forms and uses.', duration: 900 },
  { id: 'bc-present-perfect', type: 'article', title: 'Present Perfect | LearnEnglish', url: 'https://learnenglish.britishcouncil.org/free-resources/grammar/english-grammar-reference/present-perfect?page=1', level: 'B1', concepts: ['b1-present-perfect'], source: 'British Council', description: 'Reference page on present perfect meaning and contrast.', duration: 900 },
  { id: 'voa-conditionals', type: 'article', title: 'VOA Everyday Grammar: Conditionals and Voice', url: 'https://learningenglish.voanews.com/p/9395.html', level: 'B1', concepts: ['b1-first-conditional', 'b2-second-conditional', 'b2-third-conditional', 'c1-mixed-conditionals', 'c2-nuanced-conditionals'], source: 'VOA Learning English', description: 'Conditionals and passive-voice resource hub.', duration: 1200 },
  { id: 'voa-introducing-conditionals', type: 'article', title: 'VOA Everyday Grammar: Introducing Conditionals', url: 'https://learningenglish.voanews.com/a/everyday-grammar-introducing-conditionals/2778457.html', level: 'B1', concepts: ['b1-first-conditional'], source: 'VOA Learning English', description: 'Introductory article on real and unreal conditionals.', duration: 720 },
  { id: 'voa-modals', type: 'article', title: 'VOA Everyday Grammar: Modal Verbs', url: 'https://learningenglish.voanews.com/p/9404.html', level: 'B1', concepts: ['a2-modal-can', 'b1-modal-verbs', 'c1-modal-perfects'], source: 'VOA Learning English', description: 'Modal verbs hub with permission, advice, probability, and past modal forms.', duration: 1200 },
  { id: 'voa-verbs', type: 'article', title: 'VOA Everyday Grammar: Verbs', url: 'https://learningenglish.voanews.com/p/9403.html', level: 'B1', concepts: ['a2-present-continuous', 'a2-past-simple', 'b1-past-continuous', 'b1-future-will', 'b1-reported-speech-intro'], source: 'VOA Learning English', description: 'Verb and tense resource hub with progressive, perfect, future, and reported-speech topics.', duration: 1200 },
  { id: 'voa-phrasal-verbs', type: 'article', title: 'VOA Everyday Grammar: Phrasal Verbs', url: 'https://learningenglish.voanews.com/p/9412.html', level: 'B1', concepts: ['b1-phrasal-verbs-common'], source: 'VOA Learning English', description: 'Phrasal verb hub with common and separable patterns.', duration: 900 },
  { id: 'voa-sentence-patterns', type: 'article', title: 'VOA Everyday Grammar: Sentence Patterns', url: 'https://learningenglish.voanews.com/p/9420.html', level: 'C1', concepts: ['c1-cleft-sentences', 'c1-fronting-emphasis', 'c2-advanced-cohesion', 'c2-rhetorical-devices'], source: 'VOA Learning English', description: 'Advanced sentence-pattern and emphasis resource hub.', duration: 1200 },
  { id: 'voa-inversion', type: 'article', title: 'VOA Improve Your Writing with Inversion, Part 1', url: 'https://learningenglish.voanews.com/a/improve-your-writing-with-inversion-part-1/4500912.html', level: 'C1', concepts: ['c1-inversion'], source: 'VOA Learning English', description: 'Focused explanation of inversion for emphasis in writing.', duration: 720 },
  { id: 'voa-ellipsis', type: 'article', title: 'VOA What Are Elliptical Structures?', url: 'https://learningenglish.voanews.com/a/what-are-elliptical-structures-/6674563.html', level: 'C2', concepts: ['c2-ellipsis-substitution'], source: 'VOA Learning English', description: 'Focused explanation of elliptical structures in speech and writing.', duration: 720 },
  { id: 'bc-a2-vocabulary', type: 'article', title: 'British Council A1-A2 Vocabulary', url: 'https://learnenglish.britishcouncil.org/free-resources/vocabulary/a1-a2', level: 'A2', concepts: ['vocabulary/a2'], source: 'British Council', description: 'A1-A2 vocabulary hub organised by everyday topics.', duration: 1200 },
  { id: 'bc-b1-b2-vocabulary', type: 'article', title: 'British Council B1-B2 Vocabulary', url: 'https://learnenglish.britishcouncil.org/free-resources/vocabulary/b1-b2', level: 'B1', concepts: ['vocabulary/b1', 'vocabulary/b2'], source: 'British Council', description: 'B1-B2 vocabulary hub organised by topic and situation.', duration: 1200 },
  { id: 'voa-idioms', type: 'article', title: 'VOA Learning English Expressions or Idioms', url: 'https://learningenglish.voanews.com/a/learning-english-expressions-or-idioms/7759223.html', level: 'C2', concepts: ['b2-idioms', 'c2-idiomatic-expressions'], source: 'VOA Learning English', description: 'Overview of how to approach and interpret idiomatic expressions.', duration: 480 },
  { id: 'voa-mile-idioms', type: 'article', title: 'VOA Mile Expressions', url: 'https://learningenglish.voanews.com/a/english-s-mile-expressions-are-a-mile-long/6628480.html', level: 'C2', concepts: ['c2-idiomatic-expressions', 'c2-proverbs-culture'], source: 'VOA Learning English', description: 'Story-based idiom examples around the word mile.', duration: 420 },
  { id: 'bc-a2-speaking', type: 'article', title: 'British Council A2 Speaking', url: 'https://learnenglish.britishcouncil.org/skills/speaking/a2-speaking', level: 'A2', concepts: ['speaking/a2'], source: 'British Council', description: 'A2 speaking practice hub for personal information and everyday talk.', duration: 1200 },
  { id: 'bc-b1-speaking', type: 'article', title: 'British Council B1 Speaking', url: 'https://learnenglish.britishcouncil.org/free-resources/speaking/b1', level: 'B1', concepts: ['speaking/b1'], source: 'British Council', description: 'B1 speaking practice hub for explaining opinions and plans.', duration: 1200 },
  { id: 'bc-b2-speaking', type: 'article', title: 'British Council B2 Speaking', url: 'https://learnenglish.britishcouncil.org/free-resources/speaking/b2', level: 'B2', concepts: ['speaking/b2'], source: 'British Council', description: 'B2 speaking practice hub for persuasion, problem-solving, and discussion.', duration: 1200 },
  { id: 'bc-b1-agreeing-pdf', type: 'transcript', title: 'British Council Speaking B1: Agreeing and Disagreeing', url: 'https://learnenglish.britishcouncil.org/sites/podcasts/files/LearnEnglish-Speaking-B1-Agreeing-and-disagreeing.pdf', level: 'B1', concepts: ['b1-opinion-expressions'], source: 'British Council', description: 'Printable speaking lesson on agreeing and disagreeing.', duration: 600 },
  { id: 'bc-b2-persuading', type: 'article', title: 'British Council Persuading Someone to Do Something', url: 'https://learnenglish.britishcouncil.org/skills/speaking/b2-speaking/persuading-someone-do-something', level: 'B2', concepts: ['b2-discussion-strategies', 'c1-persuasion-techniques'], source: 'British Council', description: 'Speaking lesson on persuasion language and strategies.', duration: 600 },
  { id: 'bc-a2-listening', type: 'article', title: 'British Council A2 Listening', url: 'https://learnenglish.britishcouncil.org/skills/listening/a2-listening', level: 'A2', concepts: ['listening/a2'], source: 'British Council', description: 'A2 listening practice hub for clear everyday input.', duration: 1200 },
  { id: 'bc-b1-listening', type: 'article', title: 'British Council B1 Listening', url: 'https://learnenglish.britishcouncil.org/skills/listening/b1-listening', level: 'B1', concepts: ['listening/b1'], source: 'British Council', description: 'B1 listening practice hub for meetings, interviews, and familiar topics.', duration: 1200 },
  { id: 'bc-b2-listening', type: 'article', title: 'British Council B2 Listening', url: 'https://learnenglish.britishcouncil.org/skills/listening/b2-listening', level: 'B2', concepts: ['listening/b2'], source: 'British Council', description: 'B2 listening practice hub for extended and authentic input.', duration: 1200 },
  { id: 'bc-c1-listening', type: 'article', title: 'British Council C1 Listening', url: 'https://learnenglish.britishcouncil.org/skills/listening/c1-listening', level: 'C1', concepts: ['listening/c1', 'listening/c2'], source: 'British Council', description: 'C1 listening practice hub for abstract and complex speech.', duration: 1200 },
  { id: 'bc-b1-worklife-pdf', type: 'transcript', title: 'British Council Listening B1: Work-life Balance', url: 'https://learnenglish.britishcouncil.org/sites/podcasts/files/LearnEnglish-Listening-B1-Work-life-balance.pdf', level: 'B1', concepts: ['b1-opinion-expressions'], source: 'British Council', description: 'Printable listening lesson on work-life balance.', duration: 600 },
  { id: 'bc-b2-business-interview-pdf', type: 'transcript', title: 'British Council Listening B2: A Business Interview', url: 'https://learnenglish.britishcouncil.org/sites/podcasts/files/LearnEnglish-Listening-B2-A-business-interview.pdf', level: 'B2', concepts: ['b2-presentation-skills', 'b2-formal-register'], source: 'British Council', description: 'Printable listening lesson on business interview language.', duration: 600 },
  { id: 'bc-c1-two-books-pdf', type: 'transcript', title: 'British Council Listening C1: An Interview About Two Books', url: 'https://learnenglish.britishcouncil.org/sites/podcasts/files/LearnEnglish-Listening-C1-An-interview-about-two-books.pdf', level: 'C1', concepts: ['c1-literary-devices'], source: 'British Council', description: 'Printable C1 listening lesson with book-related discussion.', duration: 600 },
  { id: 'bc-a2-writing', type: 'article', title: 'British Council A2 Writing', url: 'https://learnenglish.britishcouncil.org/free-resources/writing/a2', level: 'A2', concepts: ['writing/a2'], source: 'British Council', description: 'A2 writing practice hub for short messages and descriptions.', duration: 1200 },
  { id: 'bc-b1-writing', type: 'article', title: 'British Council B1 Writing', url: 'https://learnenglish.britishcouncil.org/skills/writing/b1-writing', level: 'B1', concepts: ['writing/b1'], source: 'British Council', description: 'B1 writing practice hub for connected personal texts.', duration: 1200 },
  { id: 'bc-b2-writing', type: 'article', title: 'British Council B2 Writing', url: 'https://learnenglish.britishcouncil.org/skills/writing/b2-writing', level: 'B2', concepts: ['writing/b2'], source: 'British Council', description: 'B2 writing practice hub for reports, reviews, and formal communication.', duration: 1200 },
  { id: 'bc-c1-writing', type: 'article', title: 'British Council C1 Writing', url: 'https://learnenglish.britishcouncil.org/free-resources/writing/c1', level: 'C1', concepts: ['writing/c1', 'writing/c2'], source: 'British Council', description: 'C1 writing practice hub for clear, well-structured advanced texts.', duration: 1200 },
  { id: 'bc-a2-profile-pdf', type: 'transcript', title: 'British Council Writing A2: A Personal Profile', url: 'https://learnenglish.britishcouncil.org/sites/podcasts/files/LearnEnglish-Writing-A2-A-personal-profile.pdf', level: 'A2', concepts: ['a2-greetings'], source: 'British Council', description: 'Printable A2 writing lesson on creating a personal profile.', duration: 600 },
  { id: 'bc-b1-reflective-pdf', type: 'transcript', title: 'British Council Writing B1: Reflective Writing', url: 'https://learnenglish.britishcouncil.org/sites/podcasts/files/LearnEnglish-Writing-B1-Reflective-writing.pdf', level: 'B1', concepts: ['b1-opinion-expressions'], source: 'British Council', description: 'Printable B1 writing lesson on reflection and personal explanation.', duration: 600 },
  { id: 'bc-b2-cv-pdf', type: 'transcript', title: 'British Council Writing B2: A CV', url: 'https://learnenglish.britishcouncil.org/sites/podcasts/files/LearnEnglish-Writing-B2-A-CV.pdf', level: 'B2', concepts: ['b2-formal-register'], source: 'British Council', description: 'Printable B2 writing lesson on professional profile writing.', duration: 600 },
  { id: 'bc-c1-opinion-pdf', type: 'transcript', title: 'British Council Writing C1: An Opinion Essay', url: 'https://learnenglish.britishcouncil.org/sites/podcasts/files/LearnEnglish-Writing-C1-An-opinion-essay.pdf', level: 'C1', concepts: ['c1-persuasion-techniques'], source: 'British Council', description: 'Printable C1 writing lesson on advanced opinion writing.', duration: 600 },
  { id: 'voa-writing-tips', type: 'article', title: 'VOA Writing Topics and Tips', url: 'https://learningenglish.voanews.com/p/9422.html', level: 'B2', concepts: ['b2-argument-essays', 'c1-academic-essays', 'c2-publishable-writing'], source: 'VOA Learning English', description: 'Writing topics and style advice for practical and academic communication.', duration: 900 },
  { id: 'bc-b2-c1-stories', type: 'article', title: 'British Council B2-C1 Stories', url: 'https://learnenglish.britishcouncil.org/general-english/story-zone/b2-c1-stories', level: 'B2', concepts: ['b2-formal-register', 'c1-literary-devices', 'c2-stylistic-variation'], source: 'British Council', description: 'Upper-intermediate and advanced story collection for discourse and style.', duration: 1200 },
  { id: 'bc-c1-reading', type: 'article', title: 'British Council C1 Reading', url: 'https://learnenglish.britishcouncil.org/free-resources/reading/c1', level: 'C1', concepts: ['c1-academic-essays', 'c1-professional-reports', 'c2-specialized-vocabulary'], source: 'British Council', description: 'Advanced reading practice for complex and specialised texts.', duration: 1200 },
  { id: 'bc-c1-state-world', type: 'article', title: 'British Council C1 Reading: The State of the World', url: 'https://learnenglish.britishcouncil.org/skills/reading/c1-reading/state-world', level: 'C1', concepts: ['c1-nuance-certainty', 'c2-rhetorical-devices'], source: 'British Council', description: 'Advanced article useful for nuance, interpretation, and discourse discussion.', duration: 900 },
  { id: 'bc-c1-advice', type: 'article', title: 'British Council: How to Get Your English to C1 Level', url: 'https://learnenglish.britishcouncil.org/node/11552', level: 'C1', concepts: ['c1-fronting-emphasis', 'c2-publishable-writing'], source: 'British Council', description: 'Advice on moving from upper-intermediate to advanced English use.', duration: 720 },
  { id: 'voa-level2', type: 'article', title: "VOA Let's Learn English Level 2", url: 'https://learningenglish.voanews.com/p/6765.html', level: 'B1', concepts: ['b1-travel-vocabulary', 'b1-opinion-expressions'], source: 'VOA Learning English', description: 'Intermediate course page with lessons combining speaking, vocabulary, and writing.', duration: 1200 },
  { id: 'voa-level1', type: 'article', title: "VOA Let's Learn English Level 1", url: 'https://learningenglish.voanews.com/p/5644.html', level: 'A2', concepts: ['a2-greetings', 'a2-questions-wh'], source: 'VOA Learning English', description: 'Beginner course page with practical lessons on basic communication.', duration: 1200 }
]

const trackDirs = ['grammar', 'vocabulary', 'listening', 'speaking', 'writing']
const resourceTypeDirs = ['article', 'youtube', 'podcast', 'audio', 'transcript', 'dialogue', 'pronunciation-sample']

const previousLevelTailConcept = {}
for (let i = 1; i < levelOrder.length; i++) {
  const previousRoad = blueprint.roadmap.find((road) => road.level === levelOrder[i - 1])
  if (previousRoad) {
    previousLevelTailConcept[levelOrder[i]] = previousRoad.conceptOrdering[previousRoad.conceptOrdering.length - 1]?.conceptId
  }
}

function inferTrackFromTaxonomy(taxonomy) {
  const first = taxonomy.split('/')[0]
  return trackOrder.includes(first) ? first : 'grammar'
}

function slugToWords(value) {
  return value.replace(/-/g, ' ')
}

function capitalizeWords(value) {
  return value
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function stableString(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function trackLabel(track) {
  return track.charAt(0).toUpperCase() + track.slice(1)
}

function buildRussianHint(level, concept, competency) {
  if (!['A2', 'B1'].includes(level)) return undefined
  return `Сфокусируйся на теме "${concept.name}" и используй её для цели "${competency.name}". Сначала замечай форму, затем применяй её в контексте ${slugToWords(competency.contextDomains[0] ?? 'daily-life')}.`
}

function buildExplanation(concept, competency, contextDomain) {
  const context = slugToWords(contextDomain ?? 'daily-life')
  const errors = (concept.commonErrors ?? []).slice(0, 2).map((item) => slugToWords(item)).join(', ')
  const repairs = (concept.repairStrategies ?? []).slice(0, 2).map((item) => slugToWords(item)).join(' and ')
  return `This lesson builds ${concept.name.toLowerCase()} so you can ${competency.description.toLowerCase()} in ${context}. Notice the pattern, compare it with common learner issues such as ${errors || 'form and usage confusion'}, and practise a repair loop with ${repairs || 'retrieval and contrastive practice'}.`
}

function buildExamples(track, concept, competency, contextDomain) {
  const context = slugToWords(contextDomain ?? 'daily-life')
  const name = concept.name

  if (track === 'speaking') {
    return [
      { english: `Hi, I'm Alex, and today I want to explain ${name.toLowerCase()} in a simple ${context} conversation.`, note: 'Open with a clear speaking purpose.' },
      { english: `From my point of view, this choice works better because it sounds clearer and more natural.`, note: 'Model opinion and support language.' },
      { english: `Could you explain that again? I want to make sure I understood the idea correctly.`, note: 'Model clarification in interaction.' },
    ]
  }

  if (track === 'writing') {
    return [
      { english: `I'm writing to share a clear example of ${name.toLowerCase()} in a ${context} context.`, note: 'Model purposeful opening sentence.' },
      { english: `The main point is easy to follow because each sentence adds one useful detail.`, note: 'Model cohesion and control.' },
      { english: `As a result, the message sounds more precise, natural, and appropriate for the reader.`, note: 'Model effect and conclusion.' },
    ]
  }

  if (track === 'listening') {
    return [
      { english: `In the recording, the speaker introduces the topic before giving the key detail.`, note: 'Listen for structure first.' },
      { english: `The second speaker signals agreement, then adds a short contrast.`, note: 'Notice discourse markers.' },
      { english: `At the end, the conversation returns to the main point in a more natural way.`, note: 'Track how ideas are recycled.' },
    ]
  }

  if (track === 'vocabulary') {
    return [
      { english: `The key words in ${name.toLowerCase()} become easier to remember when they appear in a familiar ${context} situation.`, note: 'Connect words to situation.' },
      { english: `Use the new expression in a short sentence before trying a longer one.`, note: 'Move from controlled to freer use.' },
      { english: `Choose words that sound natural together instead of translating each item separately.`, note: 'Focus on collocation.' },
    ]
  }

  return [
    { english: `This sentence gives a controlled example of ${name.toLowerCase()} in a practical ${context} situation.`, note: 'Notice how the form supports the meaning.' },
    { english: `A stronger version sounds more natural because the structure matches the speaker's purpose.`, note: 'Compare natural and unnatural choices.' },
    { english: `When you reuse the pattern in a new context, accuracy and flexibility both improve.`, note: 'Reuse the pattern with a new idea.' },
  ]
}

function buildChecklist(track, concept, competency) {
  const focus = concept.name.toLowerCase()
  const competencyName = competency.name.toLowerCase()
  return [
    { id: `${concept.id}-check-1`, label: `I can explain the main idea behind ${focus}`, required: true },
    { id: `${concept.id}-check-2`, label: `I can use ${focus} to support ${competencyName}`, required: true },
    { id: `${concept.id}-check-3`, label: `I can correct at least one common mistake related to ${focus}`, required: true },
  ]
}

function buildExercises(track, concept, competency) {
  const focus = concept.name
  const competencyName = competency.name
  const baseId = stableString(concept.id)

  if (track === 'speaking') {
    return [
      { id: `${baseId}-monologue`, type: 'monologue', prompt: `Speak for one minute and explain how ${focus.toLowerCase()} helps you with ${competencyName.toLowerCase()}.`, explanation: 'Focus on clear structure and useful phrases.', difficulty: Math.min(10, concept.difficulty) },
      { id: `${baseId}-shadowing`, type: 'shadowing', prompt: `Repeat one strong model sentence from the lesson and keep the stress pattern clear.`, explanation: 'Use shadowing to stabilise rhythm and chunking.', difficulty: Math.min(10, concept.difficulty + 1) },
      { id: `${baseId}-free`, type: 'free-answer', prompt: `Write two phrases you want to sound more natural with when discussing ${focus.toLowerCase()}.`, explanation: 'Name the phrases before freer speaking.', difficulty: Math.min(10, concept.difficulty) },
    ]
  }

  if (track === 'writing') {
    return [
      { id: `${baseId}-writing`, type: 'writing', prompt: `Write 80-120 words that use ${focus.toLowerCase()} in a clear ${competencyName.toLowerCase()} task.`, explanation: 'Draft first, then revise for accuracy and flow.', difficulty: Math.min(10, concept.difficulty + 1) },
      { id: `${baseId}-rewrite`, type: 'rewrite', prompt: `Rewrite a short message so that the language sounds more precise and natural.`, answer: 'Open response', explanation: 'Improve clarity, cohesion, and accuracy.', difficulty: Math.min(10, concept.difficulty) },
      { id: `${baseId}-free`, type: 'free-answer', prompt: `List two editing checks that help you avoid a common ${focus.toLowerCase()} mistake.`, explanation: 'Turn error patterns into revision habits.', difficulty: Math.min(10, concept.difficulty) },
    ]
  }

  if (track === 'listening') {
    return [
      { id: `${baseId}-gist`, type: 'free-answer', prompt: `After listening, write the main idea in one sentence.`, explanation: 'Practise gist before detail.', difficulty: Math.min(10, concept.difficulty) },
      { id: `${baseId}-detail`, type: 'multiple-choice', prompt: `What kind of detail should you listen for first: purpose, random words, or every grammar choice?`, answer: 'purpose', explanation: 'Purpose and structure usually help before isolated details.', difficulty: Math.min(10, concept.difficulty) },
      { id: `${baseId}-reflect`, type: 'free-answer', prompt: `Name one signal word or phrase that helped you follow the recording.`, explanation: 'Notice the cues that organize speech.', difficulty: Math.min(10, concept.difficulty + 1) },
    ]
  }

  if (track === 'vocabulary') {
    return [
      { id: `${baseId}-mc`, type: 'multiple-choice', prompt: `Choose the best learning goal for ${focus.toLowerCase()}: isolated memorisation, contextual use, or avoiding all repetition.`, answer: 'contextual use', explanation: 'Vocabulary grows faster when tied to meaningful context.', difficulty: Math.min(10, concept.difficulty) },
      { id: `${baseId}-translate`, type: 'translate', prompt: `Translate one idea from your first language into natural English using the target vocabulary.`, answer: 'Open response', explanation: 'Translate meaning, not word-by-word form.', difficulty: Math.min(10, concept.difficulty + 1) },
      { id: `${baseId}-free`, type: 'free-answer', prompt: `Write one collocation or fixed phrase that belongs with ${focus.toLowerCase()}.`, explanation: 'Store words in chunks, not alone.', difficulty: Math.min(10, concept.difficulty) },
    ]
  }

  return [
    { id: `${baseId}-mc`, type: 'multiple-choice', prompt: `Which learning move best fits ${focus.toLowerCase()}: notice the pattern, ignore meaning, or avoid comparison?`, answer: 'notice the pattern', explanation: 'Noticing patterns is the first controlled step.', difficulty: Math.min(10, concept.difficulty) },
    { id: `${baseId}-fill`, type: 'fill-blank', prompt: `Complete the sentence with a more natural structure for this context.`, answer: 'Open response', explanation: 'Focus on choosing the structure that matches the communicative goal.', difficulty: Math.min(10, concept.difficulty + 1) },
    { id: `${baseId}-rewrite`, type: 'rewrite', prompt: `Rewrite the sentence so it sounds clearer and avoids a common learner error.`, answer: 'Open response', explanation: 'Use contrastive correction to stabilise the pattern.', difficulty: Math.min(10, concept.difficulty) },
  ]
}

function buildInputComplexity(level, competency, concept) {
  const levelIndex = levelOrder.indexOf(level)
  return {
    lexicalDensity: Math.min(0.75, 0.28 + levelIndex * 0.08),
    speechRateWpm: 105 + levelIndex * 18,
    accent: levelIndex >= 3 ? 'mixed' : 'international',
    noiseLevel: Math.min(0.35, 0.05 + levelIndex * 0.05),
    discourseComplexity: Math.min(0.9, 0.25 + levelIndex * 0.12),
    syntacticComplexity: Math.min(0.9, 0.22 + levelIndex * 0.13),
  }
}

function buildProductionTask(lessonId, track, concept, competency, contextDomain) {
  if (track !== 'speaking' && track !== 'writing') return undefined
  const mode = track
  const context = slugToWords(contextDomain ?? 'daily-life')
  return {
    id: `${lessonId}-production`,
    mode,
    prompt: `${mode === 'speaking' ? 'Speak' : 'Write'} about a realistic ${context} situation and show how ${concept.name.toLowerCase()} supports ${competency.name.toLowerCase()}.`,
    ...(mode === 'speaking' ? { minSeconds: 90 } : { minWords: 120 }),
    feedbackRubric: [
      'clear communicative goal',
      'accurate use of the target concept',
      'natural language for the context',
      mode === 'speaking' ? 'fluency and intelligibility' : 'cohesion and register',
    ],
  }
}

function resourceIdsForLesson(level, track, conceptId, competencyId) {
  const ids = []

  const add = (...values) => {
    for (const value of values) {
      if (value && !ids.includes(value)) ids.push(value)
    }
  }

  if (track === 'grammar') {
    if (level === 'A2') add('bc-a2-grammar')
    if (['B1', 'B2'].includes(level)) add('bc-b1-b2-grammar')
    if (['C1', 'C2'].includes(level)) add('bc-c1-grammar')
  }
  if (track === 'vocabulary') {
    if (level === 'A2') add('bc-a2-vocabulary', 'voa-level1')
    if (['B1', 'B2'].includes(level)) add('bc-b1-b2-vocabulary', 'voa-level2')
    if (['C1', 'C2'].includes(level)) add('bc-c1-reading', 'bc-b2-c1-stories')
  }
  if (track === 'speaking') {
    if (level === 'A2') add('bc-a2-speaking')
    if (level === 'B1') add('bc-b1-speaking', 'bc-b1-agreeing-pdf')
    if (level === 'B2') add('bc-b2-speaking', 'bc-b2-persuading')
    if (['C1', 'C2'].includes(level)) add('bc-c1-advice', 'bc-b2-speaking')
  }
  if (track === 'listening') {
    if (level === 'A2') add('bc-a2-listening')
    if (level === 'B1') add('bc-b1-listening', 'bc-b1-worklife-pdf')
    if (level === 'B2') add('bc-b2-listening', 'bc-b2-business-interview-pdf')
    if (['C1', 'C2'].includes(level)) add('bc-c1-listening', 'bc-c1-two-books-pdf')
  }
  if (track === 'writing') {
    if (level === 'A2') add('bc-a2-writing', 'bc-a2-profile-pdf')
    if (level === 'B1') add('bc-b1-writing', 'bc-b1-reflective-pdf')
    if (level === 'B2') add('bc-b2-writing', 'bc-b2-cv-pdf')
    if (['C1', 'C2'].includes(level)) add('bc-c1-writing', 'bc-c1-opinion-pdf')
  }

  if (conceptId.includes('present-simple')) add('bc-present-simple')
  if (conceptId.includes('present-perfect')) add('bc-present-perfect')
  if (conceptId.includes('conditional')) add('voa-conditionals', 'voa-introducing-conditionals')
  if (conceptId.includes('modal')) add('voa-modals')
  if (conceptId.includes('phrasal')) add('voa-phrasal-verbs')
  if (conceptId.includes('reported') || conceptId.includes('cohesion') || conceptId.includes('cleft')) add('voa-sentence-patterns')
  if (conceptId.includes('inversion')) add('voa-inversion')
  if (conceptId.includes('ellipsis')) add('voa-ellipsis')
  if (conceptId.includes('idiom') || conceptId.includes('proverb')) add('voa-idioms', 'voa-mile-idioms')
  if (conceptId.includes('essay') || conceptId.includes('report') || conceptId.includes('publishable') || conceptId.includes('writing')) add('voa-writing-tips')
  if (conceptId.includes('persuasion') || conceptId.includes('discussion') || conceptId.includes('opinion')) add('bc-b2-persuading', 'bc-b1-agreeing-pdf')
  if (conceptId.includes('travel')) add('voa-level2')
  if (conceptId.includes('greetings') || conceptId.includes('questions-wh')) add('voa-level1')
  if (conceptId.includes('literary') || conceptId.includes('stylistic')) add('bc-b2-c1-stories')
  if (conceptId.includes('specialized') || conceptId.includes('rhetorical')) add('bc-c1-reading', 'bc-c1-state-world')

  const competency = competencyById.get(competencyId)
  if (competency) {
    if (competency.track === 'writing') add('voa-writing-tips')
    if (competency.track === 'listening' && level === 'B2') add('bc-b2-business-interview-pdf')
  }

  return ids.slice(0, 3)
}

function spiralConcepts(level, fallbackConceptIds) {
  const extra = previousLevelTailConcept[level]
  if (!extra) return []
  return fallbackConceptIds.includes(extra) ? [] : [extra]
}

function createConceptLesson(concept, indexWithinLevel) {
  const competency = competencyById.get(concept.primaryCompetencies[0])
  if (!competency) {
    throw new Error(`Missing competency for concept ${concept.id}`)
  }

  let track = inferTrackFromTaxonomy(concept.taxonomy)
  if (track === 'grammar' && competency.track === 'speaking' && concept.id.includes('greetings')) {
    track = 'speaking'
  }

  const conceptIds = [concept.id]
  if (indexWithinLevel === 0) {
    conceptIds.push(...spiralConcepts(concept.level, conceptIds))
  }

  const contextDomain = competency.contextDomains[0] ?? 'daily-life'
  const cognitiveOperation = competency.cognitiveOperations[0] ?? 'explanation'
  const lessonId = concept.id

  return {
    id: lessonId,
    title: concept.name,
    level: concept.level,
    track,
    estimatedMinutes: Math.min(45, 18 + concept.difficulty * 3),
    tags: [concept.level.toLowerCase(), track, ...concept.taxonomy.split('/').slice(1)],
    concepts: conceptIds,
    primaryCompetencyId: competency.id,
    supportingCompetencyIds: concept.primaryCompetencies.slice(1),
    contextDomain,
    cognitiveOperation,
    resources: resourceIdsForLesson(concept.level, track, concept.id, competency.id),
    prerequisites: concept.prerequisites.filter((value) => conceptById.has(value)),
    explanation: {
      english: buildExplanation(concept, competency, contextDomain),
      ...(buildRussianHint(concept.level, concept, competency) ? { russianHint: buildRussianHint(concept.level, concept, competency) } : {}),
    },
    examples: buildExamples(track, concept, competency, contextDomain),
    checklist: buildChecklist(track, concept, competency),
    exercises: buildExercises(track, concept, competency),
    ...(track === 'speaking' || track === 'writing'
      ? { productionTask: buildProductionTask(lessonId, track, concept, competency, contextDomain) }
      : {}),
    ...(track === 'listening'
      ? { inputComplexity: buildInputComplexity(concept.level, competency, concept) }
      : {}),
    commonMistakes: (concept.commonErrors ?? []).slice(0, 3).map((item) => ({
      pattern: slugToWords(item),
      correction: `Use a clearer ${concept.name.toLowerCase()} form that matches the communicative goal.`,
      explanation: `This lesson treats ${slugToWords(item)} as a predictable error and repairs it through comparison and reuse.`,
    })),
  }
}

function createCompetencyLesson(competency) {
  const firstConceptId = competency.supportingConcepts[0]
  const firstConcept = firstConceptId ? conceptById.get(firstConceptId) : null
  const track = competency.track
  const contextDomain = competency.contextDomains[0] ?? 'daily-life'
  const cognitiveOperation = competency.cognitiveOperations[0] ?? 'explanation'
  const lessonId = `${competency.id}-capstone`
  const conceptsForLesson = competency.supportingConcepts.slice(0, 3)

  if (conceptsForLesson.length > 0 && !conceptsForLesson.includes(previousLevelTailConcept[competency.level]) && previousLevelTailConcept[competency.level]) {
    conceptsForLesson.push(previousLevelTailConcept[competency.level])
  }

  const fakeConcept = firstConcept ?? {
    id: competency.id,
    name: competency.name,
    difficulty: 5,
    commonErrors: ['over-control', 'low-flexibility'],
    repairStrategies: ['guided-retrieval', 'contextual-reuse'],
    level: competency.level,
  }

  return {
    id: lessonId,
    title: `${competency.name} Capstone`,
    level: competency.level,
    track,
    estimatedMinutes: 30 + (track === 'speaking' || track === 'writing' ? 5 : 0),
    tags: [competency.level.toLowerCase(), track, 'capstone', ...competency.contextDomains.map((item) => stableString(item))],
    concepts: conceptsForLesson,
    primaryCompetencyId: competency.id,
    supportingCompetencyIds: [],
    contextDomain,
    cognitiveOperation,
    resources: resourceIdsForLesson(competency.level, track, competency.id, competency.id),
    prerequisites: competency.prerequisites.map((value) => `${value}-capstone`).filter(Boolean),
    explanation: {
      english: `This capstone lesson integrates ${competency.name.toLowerCase()} across ${conceptsForLesson.map((item) => conceptById.get(item)?.name.toLowerCase() ?? slugToWords(item)).join(', ')}. The goal is to perform the competency in a realistic ${slugToWords(contextDomain)} setting with better control, clearer choices, and fewer recurring errors.`,
      ...(buildRussianHint(competency.level, fakeConcept, competency) ? { russianHint: buildRussianHint(competency.level, fakeConcept, competency) } : {}),
    },
    examples: buildExamples(track, fakeConcept, competency, contextDomain),
    checklist: [
      { id: `${lessonId}-check-1`, label: `I can complete a realistic ${competency.name.toLowerCase()} task`, required: true },
      { id: `${lessonId}-check-2`, label: `I can combine the supporting concepts more naturally`, required: true },
      { id: `${lessonId}-check-3`, label: `I can self-correct at least one weak point after practice`, required: true },
    ],
    exercises: buildExercises(track, fakeConcept, competency),
    ...(track === 'speaking' || track === 'writing'
      ? { productionTask: buildProductionTask(lessonId, track, fakeConcept, competency, contextDomain) }
      : {}),
    ...(track === 'listening'
      ? { inputComplexity: buildInputComplexity(competency.level, competency, fakeConcept) }
      : {}),
    commonMistakes: (fakeConcept.commonErrors ?? []).slice(0, 2).map((item) => ({
      pattern: slugToWords(item),
      correction: `Use a clearer performance strategy for ${competency.name.toLowerCase()}.`,
      explanation: `This capstone revisits ${slugToWords(item)} as part of whole-task performance.`,
    })),
  }
}

function writeJson(filePath, value) {
  writeFileSync(filePath, JSON.stringify(value, null, 2) + '\n', 'utf-8')
}

rmSync(contentDir, { recursive: true, force: true })
mkdirSync(contentDir, { recursive: true })
mkdirSync(lessonsDir, { recursive: true })
mkdirSync(resourcesDir, { recursive: true })

for (const dir of trackDirs) {
  mkdirSync(join(lessonsDir, dir), { recursive: true })
}

for (const dir of resourceTypeDirs) {
  mkdirSync(join(resourcesDir, dir), { recursive: true })
}

const allLessons = []

for (const road of blueprint.roadmap) {
  road.conceptOrdering.forEach((entry, index) => {
    const concept = conceptById.get(entry.conceptId)
    if (!concept) throw new Error(`Missing concept ${entry.conceptId}`)
    allLessons.push(createConceptLesson(concept, index))
  })
}

for (const competency of competencies) {
  allLessons.push(createCompetencyLesson(competency))
}

for (const lesson of allLessons) {
  writeJson(join(lessonsDir, lesson.track, `${lesson.id}.json`), lesson)
}

for (const resource of resourceCatalog) {
  writeJson(join(resourcesDir, resource.type, `${resource.id}.json`), resource)
}

const manifest = {
  id: 'master-pack',
  name: 'Adaptive English Master Pack',
  version: '1.0.0',
  description: 'A full A2-C2 adaptive curriculum pack with concept coverage, competency capstones, and curated web resources.',
  author: 'english-os',
  license: 'MIT',
  levels: levelOrder,
  tracks: trackOrder,
  lessonCount: allLessons.length,
  resourceCount: resourceCatalog.length,
  minAppVersion: '1.0.0',
  createdAt: '2026-05-14T00:00:00.000Z',
  updatedAt: '2026-05-14T00:00:00.000Z',
}

writeJson(join(contentDir, 'manifest.json'), manifest)
cpSync(join(root, 'src', 'content', 'master-pack-foundation', 'README.md'), join(contentDir, 'README.md'))

console.log(`Generated master pack with ${allLessons.length} lessons and ${resourceCatalog.length} resources.`)
