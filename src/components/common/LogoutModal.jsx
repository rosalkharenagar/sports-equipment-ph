import Modal from './Modal';
import { LogOut } from 'lucide-react';

export default function LogoutModal({ isOpen, onClose, onConfirm }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Confirm Logout" maxWidth="max-w-md">
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-maroon-50 text-maroon-700">
            <LogOut className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm text-neutral-700 leading-relaxed">
              Are you sure you want to log out of your <strong>SPORTS EQUIPMENT</strong> account?
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={onClose} className="btn-outline">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className="btn-maroon">
            Logout
          </button>
        </div>
      </div>
    </Modal>
  );
}
