// RASTER project enquiries -> Supabase
(function () {
  // ===== SUPABASE CONFIG: replace both placeholders =====
  const SUPABASE_URL = 'https://vbjabblsahqgnysqqxin.supabase.co'; // https://xxxx.supabase.co
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_V6c_PZ-1hW0DvRfjZueFtw_nc9-_EUZ'; // sb_publishable_...
  // Never put a secret key (sb_secret_...) or service_role key in this file.
  // ======================================================

  const form = document.getElementById('enquiryForm');
  if (!form) return;
  const button = form.querySelector('button[type="submit"]');
  const status = document.getElementById('enquiryStatus');
  const fallback = 'Please check your connection and try again. Your details are still in the form.';
  let client = null;

  function show(message, isError) {
    status.textContent = message;
    status.classList.toggle('is-error', !!isError);
  }

  function getClient() {
    const configured = SUPABASE_URL.startsWith('https://') &&
      SUPABASE_PUBLISHABLE_KEY.startsWith('sb_publishable_');
    if (!client && configured && window.supabase) {
      client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false }
      });
    }
    return client;
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (button.disabled) return;

    const data = new FormData(form);
    const value = (key) => String(data.get(key) || '').trim();
    if (value('hp_field')) return show('Your request was not sent. ' + fallback, true);

    // Only the seven columns the anon role may insert
    const row = {
      name: value('name'),
      email: value('email'),
      phone: value('phone'),
      company_name: value('company_name'),
      service_type: value('service_type'),
      project_description: value('project_description'),
      budget_range: value('budget_range')
    };
    if (Object.values(row).some((v) => !v)) {
      return show('Please fill in all the fields.', true);
    }

    const digits = row.phone.replace(/\D/g, '').length;
    if (digits < 7 || digits > 15) {
      return show('Please enter a valid WhatsApp number.', true);
    }

    button.disabled = true;
    button.textContent = 'Sending…';
    show('', false);
    try {
      const db = getClient();
      if (!db) throw new Error('Supabase is not configured or did not load');
      // No .select(): anon has no permission to read rows back
      const { error } = await db.from('project_enquiries').insert(row);
      if (error) throw error;
      form.reset();
      show('Thank you. We’ve received your project request and will be in touch soon by email or WhatsApp.', false);
    } catch (error) {
      console.error('Enquiry failed:', error.code || '', error.message);
      show('Your request was not sent. ' + fallback, true);
    } finally {
      button.disabled = false;
      button.textContent = 'Send my project request';
    }
  });

  button.disabled = false;
})();