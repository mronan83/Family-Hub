import { Button } from '@familywise/ui';
import Image from 'next/image';

/**
 * [PTS-03-d][RWD-01-a][D-167] A photo in a form's Picture group, with Remove photo: it submits a
 * form outside the one it sits in (`removeForm`, by id), as forms can't nest (WP-135).
 */
export function PhotoRow({
  url,
  alt,
  removeForm,
}: {
  url: string;
  alt: string;
  removeForm: string;
}) {
  return (
    <li className="fw-cell fw-photo">
      <Image src={url} alt={alt} width={56} height={56} unoptimized className="fw-reward__photo" />
      <span className="fw-muted">The photo shows instead of the icon.</span>
      <Button type="submit" form={removeForm} variant="ghost" icon="trash">
        Remove photo
      </Button>
    </li>
  );
}
