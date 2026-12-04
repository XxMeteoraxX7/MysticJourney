/* Copyright 2026 StealthyPsycho (Vioi). All rights reserved in original contributions. */
import { FEEDBACK_ORIGIN } from './feedback-service.js';

const boards = {
  reviews: {
    title: 'Player reviews',
    intro: 'Tell other players about your time in Meridianscar Online.',
    formTitle: 'Write a review',
    prompt: 'What stood out on your journey?',
    button: 'Post review',
    comments: 'Community reviews',
    empty: 'No reviews yet. Be the first to share your experience.'
  },
  feedback: {
    title: 'Change requests & bug reports',
    intro: 'Suggest an improvement or tell us where something went wrong.',
    formTitle: 'Leave feedback',
    prompt: 'For a bug, describe what you tried and what happened. For a change, describe what you’d like to see.',
    button: 'Post feedback',
    comments: 'Community feedback',
    empty: 'No feedback yet. Start with a change you’d like to see or a bug you found.'
  }
};

const kindLabels = { change: 'Change request', bug: 'Bug report' };
const dateFormat = new Intl.DateTimeFormat(undefined, {year: 'numeric', month: 'short', day: 'numeric'});

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function commentItem(entry) {
  const item = document.createElement('li');
  const header = document.createElement('header');
  const name = element('bdi', entry.name || 'Anonymous');
  name.className = 'comment-author';
  header.append(name);
  if (entry.kind !== 'review') header.append(element('span', kindLabels[entry.kind]));

  const date = new Date(entry.createdAt);
  const time = element('time', dateFormat.format(date));
  time.dateTime = date.toISOString();
  header.append(time);

  const body = element('p', entry.comment);
  body.dir = 'auto';
  item.append(header, body);
  return item;
}

function isPublicEntry(entry, board) {
  return entry && typeof entry.id === 'string' && entry.id && typeof entry.comment === 'string' &&
    (typeof entry.name === 'string' || entry.name == null) && Number.isFinite(Date.parse(entry.createdAt)) &&
    (board === 'reviews' ? entry.kind === 'review' : entry.kind === 'bug' || entry.kind === 'change');
}

function submissionId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

async function requestComments(url, options, boardSignal) {
  const request = new AbortController();
  const cancel = () => request.abort();
  boardSignal.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(cancel, 18000);
  try {
    const response = await fetch(url, { ...options, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: request.signal });
    const data = await response.json().catch(() => null);
    if (!response.ok) {
      const error = new Error('Comment service unavailable');
      if (response.status >= 400 && response.status < 500 && typeof data?.error === 'string') {
        error.feedbackMessage = data.error.slice(0, 240);
      }
      throw error;
    }
    return data;
  } finally {
    clearTimeout(timer);
    boardSignal.removeEventListener('abort', cancel);
  }
}

export function mountFeedback(container, board) {
  const copy = boards[board];
  const review = board === 'reviews';
  const controller = new AbortController();
  const displayed = new Set();
  let nextCursor = null;
  let pendingSubmission = null;
  let paging = false;

  // Only fixed page copy enters this template. Visitor text is rendered with textContent.
  container.innerHTML = `
    <section class="community-board" aria-labelledby="community-title">
      <nav class="board-tabs" aria-label="Community pages">
        <a href="#reviews" ${review ? 'aria-current="page"' : ''}>Player reviews</a>
        <a href="#feedback" ${review ? '' : 'aria-current="page"'}>Changes &amp; bugs</a>
      </nav>
      <header class="board-heading">
        <h1 id="community-title">${copy.title}</h1>
        <p>${copy.intro} No account needed.</p>
        <button type="button" class="board-jump">Read ${review ? 'reviews' : 'community feedback'}</button>
      </header>
      <div class="board-columns">
        <section class="compose-panel" aria-labelledby="compose-title">
          <h2 id="compose-title">${copy.formTitle}</h2>
          <form id="community-form" method="post">
            <fieldset class="compose-fields">
              ${review ? '' : '<label>Type<select name="kind"><option value="change">Change request</option><option value="bug">Bug report</option></select></label>'}
              <label>Public comment <textarea name="comment" required maxlength="3000" rows="5" aria-describedby="comment-help"></textarea></label>
              <p id="comment-help" class="field-hint">${copy.prompt}</p>
              <label>Display name <span>(optional)</span><input name="name" maxlength="60" type="text" autocomplete="off" aria-describedby="name-help"></label>
              <p id="name-help" class="field-hint">Use your real or player name, or leave this blank to post as Anonymous.</p>
              <details class="reply-fields">
                <summary>Private reply details <span>(optional)</span></summary>
                <p class="field-hint">Only the guide owner can see these contact fields. Leave them blank if you don’t want a reply.</p>
                <label>Email address<input name="email" maxlength="254" type="email" autocomplete="email"></label>
                <label>Discord username<input name="discord" maxlength="80" type="text" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
              </details>
              <label class="board-trap" aria-hidden="true">Leave this field empty<input name="website" tabindex="-1" autocomplete="off"></label>
              <p class="public-note">Your display name and comment are public and may be saved to GitHub. Keep contact information in the private fields.</p>
              <button id="post-comment" class="board-primary" type="submit">${copy.button}</button>
            </fieldset>
            <p id="post-status" class="board-status" role="status"></p>
          </form>
        </section>
        <section class="comments-panel" aria-labelledby="comments-heading">
          <h2 id="comments-heading" tabindex="-1">${copy.comments}</h2>
          <ol id="community-comments"></ol>
          <p id="comment-status" class="board-status" role="status"></p>
          <button id="comment-more" type="button" class="board-secondary" hidden>Load older comments</button>
        </section>
      </div>
    </section>`;

  const form = container.querySelector('#community-form');
  const fields = form.querySelector('fieldset');
  const submit = form.querySelector('#post-comment');
  const postStatus = form.querySelector('#post-status');
  const list = container.querySelector('#community-comments');
  const listStatus = container.querySelector('#comment-status');
  const more = container.querySelector('#comment-more');

  function showEntry(entry, newest) {
    if (displayed.has(entry.id)) return;
    displayed.add(entry.id);
    const item = commentItem(entry);
    if (newest) list.prepend(item);
    else list.append(item);
  }

  async function loadComments() {
    if (paging || controller.signal.aborted) return;
    paging = true;
    more.disabled = true;
    listStatus.textContent = 'Loading comments…';
    try {
      const url = new URL('/v1/comments', FEEDBACK_ORIGIN);
      url.searchParams.set('board', board);
      if (nextCursor) url.searchParams.set('before', nextCursor);
      const data = await requestComments(url, {}, controller.signal);
      if (controller.signal.aborted) return;
      if (!Array.isArray(data?.comments) || !data.comments.every(entry => isPublicEntry(entry, board)) ||
          !(data.nextCursor === null || typeof data.nextCursor === 'string')) throw new Error('Invalid response');
      data.comments.forEach(entry => showEntry(entry, false));
      nextCursor = data.nextCursor;
      listStatus.textContent = displayed.size ? '' : copy.empty;
      more.textContent = 'Load older comments';
      more.hidden = !nextCursor;
    } catch {
      if (controller.signal.aborted) return;
      listStatus.textContent = displayed.size ? 'Couldn’t load the next comments.' : 'Comments are temporarily unavailable.';
      more.textContent = 'Retry loading comments';
      more.hidden = false;
    } finally {
      paging = false;
      more.disabled = false;
    }
  }

  form.elements.comment.addEventListener('input', () => form.elements.comment.setCustomValidity(''));
  form.addEventListener('invalid', event => {
    const reply = event.target.closest('.reply-fields');
    if (reply) reply.open = true;
  }, true);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (fields.disabled || controller.signal.aborted) return;
    const values = new FormData(form);
    const payload = {
      kind: review ? 'review' : values.get('kind'),
      name: values.get('name').trim(),
      email: values.get('email').trim(),
      discord: values.get('discord').trim(),
      comment: values.get('comment').trim(),
      website: values.get('website')
    };
    if (!payload.comment) {
      form.elements.comment.setCustomValidity('Enter a comment before posting.');
      form.elements.comment.reportValidity();
      return;
    }
    fields.disabled = true;
    submit.textContent = 'Posting…';
    postStatus.textContent = '';
    try {
      const bodyKey = JSON.stringify(payload);
      if (!pendingSubmission || pendingSubmission.bodyKey !== bodyKey) {
        pendingSubmission = { bodyKey, requestId: submissionId() };
      }
      const data = await requestComments(new URL('/v1/comments', FEEDBACK_ORIGIN), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, requestId: pendingSubmission.requestId })
      }, controller.signal);
      if (controller.signal.aborted) return;
      if (!isPublicEntry(data?.entry, board)) throw new Error('Invalid response');
      showEntry(data.entry, true);
      if (listStatus.textContent === copy.empty) listStatus.textContent = '';
      pendingSubmission = null;
      form.reset();
      form.querySelector('.reply-fields').open = false;
      postStatus.textContent = review ? 'Your review has been posted.' : 'Your feedback has been posted.';
    } catch (error) {
      if (controller.signal.aborted) return;
      postStatus.textContent = error.feedbackMessage || 'Couldn’t confirm your post. Your draft is still here. Please try again.';
    } finally {
      fields.disabled = false;
      submit.textContent = copy.button;
    }
  });

  container.querySelector('.board-jump').addEventListener('click', () => {
    const heading = container.querySelector('#comments-heading');
    heading.focus({preventScroll: true});
    heading.scrollIntoView({block: 'start'});
  });
  more.addEventListener('click', loadComments);
  if (FEEDBACK_ORIGIN) {
    void loadComments();
  } else {
    fields.disabled = true;
    postStatus.textContent = 'Posting is temporarily unavailable. Please check back later.';
    listStatus.textContent = 'Comments are temporarily unavailable.';
  }

  return () => controller.abort();
}
