import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { GlassButton } from '../ui/GlassButton';
import { useFinance } from '../../context/FinanceContext';

interface AddGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddGoalModal: React.FC<AddGoalModalProps> = ({ isOpen, onClose }) => {
  const { addGoal } = useFinance();
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [targetDate, setTargetDate] = useState('2027-12-31');
  const [category, setCategory] = useState('Real Estate');
  const [notes, setNotes] = useState('');
  const [color, setColor] = useState('#42D392');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(targetAmount);
    if (!title.trim() || isNaN(num) || num <= 0) return;

    await addGoal({
      title: title.trim(),
      targetAmount: num,
      currentAmount: 0,
      targetDate,
      category,
      color,
      iconName: 'Target',
      notes: notes.trim(),
    });

    setTitle('');
    setTargetAmount('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Savings Goal"
      subtitle="Define a wealth target milestone"
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#8E9A92] mb-1">
            Goal Title
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Electric Vehicle Downpayment, Alpine Trek"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-[#F5F5F0] placeholder-[#8E9A92]/60 focus:outline-none focus:border-[#42D392]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Target Amount (₹)
            </label>
            <input
              type="number"
              step="1000"
              required
              placeholder="e.g. 500000"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-[#F5F5F0] font-mono tabular-nums focus:outline-none focus:border-[#42D392]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Target Date
            </label>
            <input
              type="date"
              required
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#171B19] border border-white/10 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#171B19] border border-white/10 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#42D392]"
            >
              <option value="Real Estate">Real Estate & Land</option>
              <option value="Safety Net">Emergency Reserve</option>
              <option value="Adventure">Travel & Adventure</option>
              <option value="Hardware">Tech & Hardware</option>
              <option value="Education">Executive Education</option>
              <option value="Vehicles">Automobile / EV</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#8E9A92] mb-1">
              Theme Accent
            </label>
            <div className="flex items-center gap-2 pt-1.5">
              {['#42D392', '#60A5FA', '#E5A84B', '#A78BFA', '#F472B6'].map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-full border-2 transition-transform ${
                    color === c ? 'scale-110 border-white' : 'border-transparent hover:scale-105'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#8E9A92] mb-1">
            Notes / Strategy (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Monthly SIP contribution allocation"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs text-[#F5F5F0] placeholder-[#8E9A92]/60 focus:outline-none focus:border-[#42D392]"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/8">
          <GlassButton variant="ghost" type="button" onClick={onClose}>
            Cancel
          </GlassButton>
          <GlassButton variant="primary" type="submit">
            Create Goal
          </GlassButton>
        </div>
      </form>
    </Modal>
  );
};
