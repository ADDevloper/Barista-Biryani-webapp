import React, { useState } from 'react';
import { Phone, ShieldCheck, X, ArrowRight, Loader2 } from 'lucide-react';
import { sendOtp, verifyOtp } from '../api/client';

export function AuthModal({ isOpen, onClose, onVerified }) {
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState('phone'); // 'phone' | 'otp'
  const [otp, setOtp] = useState('');
  const [demoOtpHint, setDemoOtpHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSendOtp = async (e) => {
    e.preventDefault();
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length !== 10) {
      setError('Please enter a valid 10-digit mobile number');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await sendOtp(cleaned);
      setDemoOtpHint(data.demoOtp || '');
      setStep('otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otp.trim().length !== 4) {
      setError('Enter the 4-digit OTP');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const data = await verifyOtp(phone.replace(/\D/g, ''), otp.trim());
      onVerified(data.user.phone, data.token);
      setStep('phone');
      setOtp('');
      setDemoOtpHint('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#211F1B]/70 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#FFF4DE] border-2 border-[#211F1B] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div className="bg-[#211F1B] text-[#FFF4DE] px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-[#F15A24]" />
            <h2 className="font-display font-bold text-lg">
              {step === 'phone' ? 'Login with Mobile No.' : 'Verify OTP'}
            </h2>
          </div>
          <button onClick={onClose} className="p-1 rounded-full hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <p className="text-sm text-[#211F1B]/75">
                Enter your mobile number. Your browser will remember you for 30 days.
              </p>
              <div className="flex items-center bg-white border-2 border-[#211F1B] rounded-xl overflow-hidden focus-within:border-[#F15A24]">
                <span className="px-3.5 py-3 bg-[#FFF4DE] border-r border-[#211F1B]/15 font-bold text-sm">
                  +91
                </span>
                <input
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="98765 43210"
                  className="flex-1 px-3.5 py-3 text-base font-bold tracking-wider outline-none"
                  autoFocus
                />
              </div>
              {error && <p className="text-xs font-bold text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-[#F15A24] text-white font-extrabold border-2 border-[#211F1B] shadow-[3px_3px_0px_#211F1B] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Send OTP <ArrowRight className="w-4 h-4" /></>}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <p className="text-sm text-[#211F1B]/75">
                We’ve sent a 4-digit code to <span className="font-bold text-[#211F1B]">+91 {phone}</span>.{' '}
                <button
                  type="button"
                  onClick={() => {
                    setStep('phone');
                    setError('');
                  }}
                  className="text-[#F15A24] font-bold underline cursor-pointer"
                >
                  Change
                </button>
              </p>
              <input
                type="text"
                maxLength={4}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="• • • •"
                className="w-full py-3 px-4 text-center text-2xl font-extrabold tracking-[0.5em] bg-white border-2 border-[#211F1B] rounded-xl outline-none focus:border-[#F15A24]"
                autoFocus
              />
              {demoOtpHint && (
                <p className="text-[11px] text-[#8D351F] font-semibold flex items-center gap-1">
                  <ShieldCheck className="w-4 h-4" /> Dev OTP from backend: <span className="font-extrabold">{demoOtpHint}</span>
                </p>
              )}
              {error && <p className="text-xs font-bold text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-[#211F1B] text-[#FFF4DE] font-extrabold border-2 border-[#211F1B] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify & Remember Me'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
