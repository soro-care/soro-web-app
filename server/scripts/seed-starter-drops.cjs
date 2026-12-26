// Run from server/: node scripts/seed-starter-drops.cjs --development
// Additive and repeatable: existing articles are never overwritten.
require('dotenv').config({ quiet: true });
const { PrismaClient } = require('@prisma/client');
const { PrismaPg } = require('@prisma/adapter-pg');
const { v2: cloudinary } = require('cloudinary');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { hash } = require('bcryptjs');

if (!process.argv.includes('--development') || process.env.NODE_ENV === 'production') {
  throw new Error('This starter seed requires --development and refuses production.');
}
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET });

const articles = [
  {
    slug: 'a-little-room-to-pause', title: 'A little room to pause', category: 'Everyday wellbeing',
    image: 'support-nature.jpg', excerpt: 'You do not have to earn every moment of rest. An invitation to make a little space in a busy day.',
    content: `<p>A packed calendar can make a pause feel like one more thing to fit in. But a pause does not need to be a perfect routine, a special place, or a whole afternoon. It can simply be a moment you choose to leave unfilled.</p>
<h2>Start with what is available</h2><p>Perhaps there is a quiet minute between tasks, a seat by a window, or a short walk you already take. Notice what you can see and hear. There is no particular feeling you need to achieve and no score to improve.</p>
<h2>A question for the day</h2><p>Ask yourself: what would make the next hour a little more manageable? Your answer might be a glass of water, a clearer task list, a conversation, or deciding that something can wait. Choose what fits your circumstances.</p>
<h2>Make room for ordinary days</h2><p>Some days will still feel difficult. A small pause is not a cure and it does not replace support when you need it. You do not have to turn rest into another performance.</p>
<p>If you would like to reflect, save a check-in in Soro and come back to it later. One honest sentence is a valid place to begin.</p>`,
  },
  {
    slug: 'listening-without-having-all-the-answers', title: 'Listening without having all the answers', category: 'Community',
    image: 'about-community.jpg', excerpt: 'You can make room for a friend without being the person who solves everything. Start with curiosity and respect.',
    content: `<p>When someone opens up, it can be tempting to rush toward an explanation or a solution. Often, a helpful first step is much simpler: give them time to say what they want to say.</p>
<h2>Ask what would help</h2><p>You might ask, “Would you like me to listen, help you think through options, or keep you company?” Let them choose. Avoid assuming that an experience you have had is exactly the same as theirs.</p>
<h2>Keep the conversation theirs</h2><p>Ask open questions and leave space for an answer. You do not need to diagnose, label, or minimize what someone tells you. It is okay to say, “I do not know what to say, but I am glad you told me.”</p>
<h2>Care includes boundaries</h2><p>Be honest about the time and support you can offer. Being a friend does not mean being available every hour or taking responsibility for another person's recovery. Encourage appropriate professional support when it is needed.</p>
<p>If someone is in immediate danger, contact local emergency services. For a directory of crisis support by country, visit <a href="https://findahelpline.com" rel="noopener noreferrer">Find A Helpline</a>. A community conversation is not emergency care.</p>
<p>Connection can begin with one small, sincere invitation: “How have things been for you lately?”</p>`,
  },
  {
    slug: 'your-first-reflection-can-be-one-sentence', title: 'Your first reflection can be one sentence', category: 'Reflection',
    image: 'blog2.png', excerpt: 'A blank page does not need a perfect answer. Try a simple starting point and make the space your own.',
    content: `<p>A reflection does not have to tell the whole story of your day. It can hold one thought you do not want to carry around in your head, or one detail you would like to remember.</p>
<h2>Choose a starting point</h2><p>Try finishing one of these sentences: “Today I noticed…”; “Something I wish I could say is…”; or “One thing I would like more space for is…” There is no required length. You can stop after a single sentence.</p>
<h2>Describe before explaining</h2><p>You may know what happened without knowing exactly how you feel about it. Write what you know and leave the rest open. Mixed feelings do not need to be resolved before they belong on the page.</p>
<h2>Return without judging</h2><p>If you revisit an entry, read it with the understanding that it captures one moment. A mood check-in is a personal observation, not a diagnosis or a complete picture of who you are.</p>
<p>Soro's SafeSpace lets you save a reflection and return later. AI assistance, when available, is optional and requires your consent. You can use the journal without it.</p>
<p>Keep identifying details out of your writing when they are not needed. Choose what you are comfortable recording, and reach out to a qualified professional when you need support beyond reflection.</p>`,
  },
];

async function main() {
  let author = await db.user.findFirst({ where: { role: 'SUPERADMIN' }, select: { id: true } }) || await db.user.findFirst({ where: { role: 'ADMIN' }, select: { id: true } });
  if (!author) {
    // A disabled system byline, not an administrator or a person who has registered.
    author = await db.user.upsert({
      where: { email: 'editorial@system.soro.invalid' }, update: {},
      create: { name: 'Soro Editorial', username: 'soro_editorial_system', email: 'editorial@system.soro.invalid',
        password: await hash(randomBytes(48).toString('hex'), 12), role: 'USER', status: 'Suspended', verifyEmail: false,
        consentGivenAt: new Date(), consentVersion: 'system-author-not-a-person', privacyPolicyVersion: 'system-author-not-a-person' },
      select: { id: true },
    });
  }
  for (const article of articles) {
    if (await db.blogPost.findUnique({ where: { slug: article.slug }, select: { id: true } })) {
      console.log(`Already present: ${article.slug}`); continue;
    }
    const image = await cloudinary.uploader.upload(path.resolve(__dirname, '../../client/public', article.image), {
      folder: 'soro-drops', public_id: article.slug, overwrite: false, resource_type: 'image',
      transformation: [{ width: 1600, height: 1600, crop: 'limit' }, { quality: 'auto:good' }],
    });
    const category = await db.blogCategory.upsert({
      where: { name: article.category }, update: {},
      create: { name: article.category, slug: article.category.toLowerCase().replace(/ /g, '-') },
    });
    await db.blogPost.create({ data: {
      slug: article.slug, title: article.title, content: article.content, excerpt: article.excerpt,
      author: author.id, featuredImage: image.secure_url, published: true, tags: [article.category.toLowerCase()],
      readTime: Math.max(1, Math.ceil(article.content.replace(/<[^>]*>/g, '').split(/\s+/).length / 200)),
      categories: { connect: { id: category.id } },
    } });
    console.log(`Created starter Drop: ${article.slug}`);
  }
}
main().catch((error) => { console.error(error instanceof Error ? error.message : 'Starter seed failed'); process.exitCode = 1; }).finally(() => db.$disconnect());
