import React from 'react';
import { Modal } from './Modal';
import { GlassButton } from './GlassButton';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'amber';
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
}) => {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="sm">
      <div className="space-y-4">
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/4 border border-white/6 text-sm text-[#8E9A92]">
          <AlertTriangle
            className={`w-5 h-5 shrink-0 mt-0.5 ${
              variant === 'danger' ? 'text-[#F87171]' : 'text-[#E5A84B]'
            }`}
          />
          <p className="leading-relaxed">{description}</p>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <GlassButton variant="ghost" onClick={onClose}>
            {cancelLabel}
          </GlassButton>
          <GlassButton
            variant={variant === 'danger' ? 'danger' : 'amber'}
            onClick={() => {
              onConfirm();
              onClose();
            }}
          >
            {confirmLabel}
          </GlassButton>
        </div>
      </div>
    </Modal>
  );
};
