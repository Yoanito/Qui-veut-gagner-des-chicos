import { pickImageAsDataUrl } from '../utils';

interface Props {
  label: string;
  value?: string;
  onChange: (v: string | undefined) => void;
}

/**
 * Une image peut être intégrée (copiée dans le JSON) ou référencée par
 * chemin, ex. « images/sapin.jpg » pour un fichier du dossier public/images.
 */
export default function ImageField({ label, value, onChange }: Props) {
  const isEmbedded = value?.startsWith('data:');
  return (
    <div className="image-field">
      <span className="small muted">{label} :</span>
      {value && <img src={value} alt="" className="image-thumb" />}
      <input
        className="input input-small"
        placeholder="aucune (ou chemin : images/fichier.jpg)"
        value={isEmbedded ? '(image intégrée)' : (value ?? '')}
        readOnly={isEmbedded}
        onChange={(e) => onChange(e.target.value || undefined)}
      />
      <button
        className="btn btn-small"
        onClick={async () => {
          const v = await pickImageAsDataUrl();
          if (v) onChange(v);
        }}
      >
        Choisir…
      </button>
      {value && (
        <button className="btn-icon" title="Retirer l'image" onClick={() => onChange(undefined)}>
          ✕
        </button>
      )}
    </div>
  );
}
