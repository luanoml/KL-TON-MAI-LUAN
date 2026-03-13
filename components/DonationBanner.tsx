
import React from 'react';
import { LABELS } from '../constants';
import QrCode from '../assets/QrCode';

const DonationBanner: React.FC = () => {
  return (
    <div className="mt-8 text-center">
      <p className="italic text-slate-600 mb-4">{LABELS.donationBanner}</p>
      <div className="inline-block p-2 bg-white rounded-xl shadow-lg">
        <QrCode />
      </div>
    </div>
  );
};
export default DonationBanner;
