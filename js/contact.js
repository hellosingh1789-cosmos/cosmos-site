document.getElementById('contactForm').addEventListener('submit', function(e) {
    e.preventDefault();

    const btn = document.getElementById('submitBtn');
    const status = document.getElementById('formStatus');
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const subject = document.getElementById('subject').value.trim();
    const message = document.getElementById('message').value.trim();

    btn.disabled = true;
    btn.textContent = 'Sending...';
    status.className = 'form-status';

    // Use Formspree to handle the email submission
    fetch('https://formspree.io/f/mjgjnekb', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ name, email, subject, message, _replyto: email })
    })
    .then(res => {
      if (res.ok) {
        status.className = 'form-status success';
        status.textContent = 'Message received — thank you, ' + name + '. Daksh will be in touch soon. Happy exploring!';
        document.getElementById('contactForm').reset();
      } else {
        throw new Error('Server error');
      }
    })
    .catch(() => {
      status.className = 'form-status error';
      status.innerHTML = 'Something went wrong sending your message. You can reach Daksh directly at <a href="mailto:daksh110207@gmail.com" style="color:var(--plasma)">daksh110207@gmail.com</a>.';
    })
    .finally(() => {
      btn.disabled = false;
      btn.innerHTML = 'Send Message <span class="submit-arrow">&#8594;</span>';
    });
  });
  document.getElementById('yr').textContent = new Date().getFullYear();
