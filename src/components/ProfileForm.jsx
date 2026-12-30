import { submitProfile } from '../actions/profile.jsx';
import { Avatar } from './Avatar.jsx';
import { Form, FormError } from './Form.jsx';
import { photoOf } from '../store/engine.js';

import { useState } from 'react';

/* Crop to a square and shrink, so the photo is small enough to store. */
function readPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file?.type.startsWith('image/')) return reject(new Error('Choose an image file.'));
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const side = Math.min(image.width, image.height);
      canvas.width = canvas.height = 264;
      canvas
        .getContext('2d')
        .drawImage(
          image,
          (image.width - side) / 2,
          (image.height - side) / 2,
          side,
          side,
          0,
          0,
          264,
          264,
        );
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('That image couldn’t be read.'));
    };
    image.src = url;
  });
}

export function ProfileForm({ user }) {
  /* undefined: unchanged, null: remove, string: new photo */
  const [photo, setPhoto] = useState(undefined);
  const [photoError, setPhotoError] = useState('');

  const pickPhoto = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    try {
      setPhoto(await readPhoto(file));
      setPhotoError('');
    } catch (error) {
      setPhotoError(error.message);
    }
  };

  return (
    <Form id="fpro" onSubmit={(form, fail) => submitProfile(form, fail, photo)}>
      <div className="who" style={{ marginBottom: 16 }}>
        {photo === null ? (
          <span className="muted">Photo will be removed</span>
        ) : photo ? (
          <span className="av" style={{ width: 72, height: 72 }}>
            <img src={photo} alt="New photo" />
          </span>
        ) : (
          <Avatar employee={user} size={72} />
        )}
        <span>
          <label className="fld" style={{ margin: 0 }}>
            <span>Profile photo</span>
            <input type="file" accept="image/*" onChange={pickPhoto} />
          </label>
          {photoOf(user.id) && (
            <button type="button" className="lnk" onClick={() => setPhoto(null)}>
              Remove photo
            </button>
          )}
        </span>
      </div>
      {photoError && <p className="err">{photoError}</p>}
      {photo && !photoError && (
        <p className="ok-msg" role="status">
          Photo ready — click Save changes to apply.
        </p>
      )}
      <label className="fld">
        <span>Contact number</span>
        <input type="text" inputMode="tel" name="phone" defaultValue={user.phone} />
      </label>
      <label className="fld">
        <span>Emergency contact (name and number)</span>
        <input type="text" name="em" maxLength="80" defaultValue={user.emergency || ''} />
      </label>
      <FormError />
      <small className="muted">Changes are recorded in the audit log.</small>
    </Form>
  );
}
