import { Modal } from './ui';
import ReportForm from './ReportForm';

export default function ReportModal({ onClose, onDone }) {
  return <Modal onClose={onClose}><ReportForm onClose={onClose} onDone={onDone} /></Modal>;
}
