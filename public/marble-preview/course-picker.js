// The course picker (7 December 2026): Random, the default, then every course
// by name with a small plan of its road. Solo practice and the room lobby (the
// TV host or captain) share it; the room's choice is kept on the server.
import {courseChoices, courseInfo} from './courses.js';
import {courseThumbnail} from './flat-course.js';

/** The full name of a lobby choice. */
export const courseLabel = choice => choice === 'random' ? 'Random course' : courseInfo(choice).name;
/** The first word of a course's name, for tight labels. */
export const courseShort = choice => choice === 'random' ? 'Random' : courseInfo(choice).name.split(' ')[0];

const randomThumbnail = '<svg viewBox="0 0 120 64" aria-hidden="true" focusable="false"><rect width="120" height="64" rx="10" fill="#2a2160"/>'
  + '<path d="M18 46c14-24 26 8 40-14s24 4 44-16" fill="none" stroke="#5b4ca8" stroke-width="5" stroke-linecap="round"/>'
  + '<path d="M18 20c18 6 30 28 52 14s20-12 32 10" fill="none" stroke="#4a3c8f" stroke-width="5" stroke-linecap="round"/>'
  + '<text x="60" y="44" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="34" fill="#ffc244">?</text></svg>';

export function mountCoursePicker(container, onChoose) {
  container.classList.add('course-picker');
  container.setAttribute('role', 'group');
  container.setAttribute('aria-label', 'Course');
  container.innerHTML = '<span class="course-picker-label" aria-hidden="true">Course</span>';
  const buttons = new Map();
  for (const choice of courseChoices) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.course = choice;
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', courseLabel(choice));
    button.innerHTML = `<span class="course-thumb">${choice === 'random' ? randomThumbnail : courseThumbnail(choice)}</span><span class="course-name"></span>`;
    // The first word always shows; the rest of the name gives way on narrow phones.
    const [first, ...rest] = (choice === 'random' ? 'Random' : courseInfo(choice).name).split(' ');
    button.lastElementChild.textContent = first;
    if (rest.length) {
      const more = document.createElement('span');
      more.className = 'course-rest';
      more.textContent = ' ' + rest.join(' ');
      button.lastElementChild.append(more);
    }
    button.addEventListener('click', () => onChoose(choice));
    buttons.set(choice, button);
    container.append(button);
  }
  return {
    /** Show the current choice; `disabled` while a change is being sent. */
    set(choice, disabled = false) {
      for (const [id, button] of buttons) {
        const pressed = String(id === choice);
        if (button.getAttribute('aria-pressed') !== pressed) button.setAttribute('aria-pressed', pressed);
        button.disabled = disabled;
      }
    },
  };
}
