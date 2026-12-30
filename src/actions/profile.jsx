import { ProfileForm } from '../components/ProfileForm.jsx';
import { currentUser } from '../store/engine.js';
import { closeModal, openModal, toast } from '../store/overlay.js';
import { db } from '../store/state.js';
import { audit, commit } from '../store/store.js';

export function openEditProfile() {
  const user = currentUser();
  openModal(
    'Edit profile',
    <ProfileForm user={user} />,
    <>
      <button onClick={closeModal} className="btn gh">
        Cancel
      </button>
      <button className="btn" type="submit" form="fpro">
        Save profile
      </button>
    </>,
  );
}

export function submitProfile(f, fail, newPhoto) {
  const user = currentUser(),
    p = f.phone.value.trim(),
    em = f.em.value.trim();
  if (p.replace(/\D/g, '').length < 10) return fail('Enter a valid contact number.');
  const ch = [];
  if (p !== user.phone) ch.push('phone');
  if (em !== (user.emergency || '')) ch.push('emergency contact');
  if (newPhoto !== undefined) ch.push('photo');
  if (!ch.length) {
    closeModal();
    return;
  }
  commit(() => {
    user.phone = p;
    user.emergency = em;
    if (newPhoto) db.photos[user.id] = newPhoto;
    else if (newPhoto === null) delete db.photos[user.id];
    audit('Updated own profile', `${user.name} (${user.code})`, 'Changed: ' + ch.join(', '));
  });
  closeModal();
  toast('Profile saved', 'ok');
}
