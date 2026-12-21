import Icon from './Icon';
import Modal from './Modal';

interface DonateDialogProps {
  onClose: () => void;
}

const PLATFORMS: { name: string; description: string; url: string }[] = [
  {
    name: 'GitHub Sponsors',
    description: 'Recurring or one-time, no platform fee',
    url: 'https://github.com/sponsors/sintaksdev',
  },
  {
    name: 'Ko-fi',
    description: 'One-time or monthly support',
    url: 'https://ko-fi.com/rendieka',
  },
  {
    name: 'Trakteer',
    description: 'Dukungan dalam Rupiah',
    url: 'https://trakteer.id/rendi_eka4',
  },
  {
    name: 'Saweria',
    description: 'Dukungan dalam Rupiah',
    url: 'https://saweria.co/rendies',
  },
];

export default function DonateDialog({ onClose }: DonateDialogProps) {
  return (
    <Modal
      title="Support this project"
      onClose={onClose}
      footer={
        <button type="button" class="btn" onClick={onClose}>
          Close
        </button>
      }
    >
      <p class="pane__note" style={{ margin: 0 }}>
        The editor is free, open source, and has no ads or telemetry. If it saves you time, a
        small donation helps keep it maintained. Every link opens in a new tab.
      </p>
      <ul class="donate__list">
        {PLATFORMS.map((platform) => (
          <li key={platform.name}>
            <a
              class="donate__link"
              href={platform.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span class="donate__text">
                <span class="donate__name">{platform.name}</span>
                <span class="donate__description">{platform.description}</span>
              </span>
              <Icon name="export" size={14} />
            </a>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
