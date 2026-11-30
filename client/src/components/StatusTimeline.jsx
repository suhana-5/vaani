import { Check } from 'lucide-react';
import { statusLabels } from '../utils/translations.js';

const stages = ['Submitted', 'Assigned', 'In Progress', 'Resolved'];

export default function StatusTimeline({ status, language = 'en' }) {
  const activeIndex = Math.max(0, stages.indexOf(status));
  return (
    <ol className="timeline" aria-label={`${language === 'kn' ? 'ದೂರು ಸ್ಥಿತಿ' : 'Complaint status'}: ${statusLabels[language][status]}`}>
      {stages.map((stage, index) => (
        <li key={stage} className={index <= activeIndex ? 'timeline-stage complete' : 'timeline-stage'}>
          <span className="timeline-dot" aria-hidden="true">{index <= activeIndex ? <Check size={15} /> : index + 1}</span>
          <span>{statusLabels[language][stage]}</span>
        </li>
      ))}
    </ol>
  );
}
