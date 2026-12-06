// A progress bar: how far along a piece of work is, with a line saying what it is
// doing. Without a value it is indeterminate: work has started, but how much is
// left isn't known yet.
//
// It draws itself when it is connected, not on 'ehtml:activated' like the other
// elements: a bar is mostly driven from JS, many times a second, and it has to
// work whether EHTML ever reaches it or not. EHTML's `data-value="${…}"` sets
// `.value` and removes the attribute, so the property is the source of truth;
// `data-value`, `data-max` and `data-label` written by hand are read too.
class EProgress extends HTMLElement {
  #value = null
  #max = 1
  #label = ''
  #labelElement = null
  #bar = null

  static get observedAttributes() {
    return [ 'data-value', 'data-max', 'data-label' ]
  }

  connectedCallback() {
    if (this.#bar) {
      return
    }
    // a property set before the element was defined sits on the instance and
    // would hide the setters; take it back through them
    for (const name of [ 'value', 'max', 'label' ]) {
      if (Object.prototype.hasOwnProperty.call(this, name)) {
        const given = this[name]
        delete this[name]
        this[name] = given
      }
    }
    this.#labelElement = document.createElement('span')
    this.#labelElement.setAttribute('data-progress-label', '')
    this.#labelElement.setAttribute('aria-live', 'polite')
    const track = document.createElement('span')
    track.setAttribute('data-progress-track', '')
    this.#bar = document.createElement('span')
    this.#bar.setAttribute('data-progress-bar', '')
    track.appendChild(this.#bar)
    this.replaceChildren(this.#labelElement, track)
    this.setAttribute('role', 'progressbar')
    this.setAttribute('aria-valuemin', '0')
    this.#show()
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (newValue === null) {
      return
    }
    if (name === 'data-value') {
      this.value = newValue
    } else if (name === 'data-max') {
      this.max = newValue
    } else {
      this.label = newValue
    }
  }

  get value() {
    return this.#value
  }

  // null, undefined or '' make the bar indeterminate
  set value(value) {
    if (value === null || value === undefined || value === '') {
      this.#value = null
    } else {
      const number = Number(value)
      this.#value = Number.isFinite(number) ? Math.min(Math.max(number, 0), this.#max) : null
    }
    this.#show()
  }

  get max() {
    return this.#max
  }

  set max(max) {
    const number = Number(max)
    this.#max = Number.isFinite(number) && number > 0 ? number : 1
    if (this.#value !== null) {
      this.#value = Math.min(this.#value, this.#max)
    }
    this.#show()
  }

  get label() {
    return this.#label
  }

  set label(label) {
    this.#label = label === null || label === undefined ? '' : String(label)
    this.#show()
  }

  // One call for a worker's progress message, which brings both at once.
  set(value, label) {
    if (label !== undefined) {
      this.#label = label === null ? '' : String(label)
    }
    this.value = value
  }

  #show() {
    if (!this.#bar) {
      return
    }
    this.#labelElement.textContent = this.#label
    this.#labelElement.hidden = this.#label === ''
    this.setAttribute('aria-valuemax', String(this.#max))
    if (this.#label) {
      this.setAttribute('aria-valuetext', this.#label)
    } else {
      this.removeAttribute('aria-valuetext')
    }
    if (this.#value === null) {
      this.setAttribute('data-indeterminate', '')
      this.removeAttribute('aria-valuenow')
      this.style.removeProperty('--e-progress-ratio')
      return
    }
    this.removeAttribute('data-indeterminate')
    this.setAttribute('aria-valuenow', String(this.#value))
    this.style.setProperty('--e-progress-ratio', String(this.#value / this.#max))
  }
}

customElements.define('e-progress', EProgress)
