import React, { useState } from 'react';
import { Phone, User, X, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function AuthModal({ isOpen, onClose, onVerified }) {
  const { sendPhoneOtp, verifyPhoneOtp, updateProfileName } = useAuth();
  const [phone, setPhone] = useState('');
  const [step, setStep] = useState('phone'); // 'phone' | 'otp' | 'name'
  const [otp, setOtp] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const resetAndClose = () => {
    setStep('phone');
    setOtp('');
    setFullName('');
    setError('');
    onClose();
  };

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
      await sendPhoneOtp(cleaned);
      setStep('otp');
    } catch (err) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otp.trim().length !== 6) {
      setError('Enter the 6-digit OTP');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const { profile } = await verifyPhoneOtp(phone.replace(/\D/g, ''), otp.trim());
      if (!profile?.full_name) {
        setStep('name');
      } else {
        setStep('phone');
        setOtp('');
        onVerified?.();
      }
    } catch (err) {
      setError(err.message || 'Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      setError('Please enter your name');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await updateProfileName(fullName.trim());
      setStep('phone');
      setOtp('');
      setFullName('');
      onVerified?.();
    } catch (err) {
      setError(err.message || 'Could not save name');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#211F1B]/70 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#FFF4DE] border-2 border-[#211F1B] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden">
        <div className="bg-[#211F1B] text-[#FFF4DE] px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {step === 'name' ? (
              <User className="w-5 h-5 text-[#F15A24]" />
            ) : (
              <Phone className="w-5 h-5 text-[#F15A24]" />
            )}
            <h2 className="font-display font-bold text-lg">
              {step === 'phone'
                ? 'Login with Mobile No.'
                : step === 'otp'
                  ? 'Verify SMS OTP'
                  : 'One Last Step'}
            </h2>
          </div>
          <button onClick={resetAndClose} className="p-1 rounded-full hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5">
          {step === 'phone' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <p className="text-sm text-[#211F1B]/75">
                Enter your mobile number. You’ll stay signed in automatically across visits.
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
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <p className="text-sm text-[#211F1B]/75">
                We’ve sent a 6-digit SMS code to{' '}
                <span className="font-bold text-[#211F1B]">+91 {phone}</span>.{' '}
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
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                placeholder="• • • • • •"
                className="w-full py-3 px-4 text-center text-2xl font-extrabold tracking-[0.4em] bg-white border-2 border-[#211F1B] rounded-xl outline-none focus:border-[#F15A24]"
                autoFocus
              />
              {error && <p className="text-xs font-bold text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-[#211F1B] text-[#FFF4DE] font-extrabold border-2 border-[#211F1B] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify & Continue'}
              </button>
            </form>
          )}

          {step === 'name' && (
            <form onSubmit={handleSaveName} className="space-y-4">
              <p className="text-sm text-[#211F1B]/75">
                What should we call you? Your name helps our kitchen label your handi and coordinate delivery.
              </p>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full px-4 py-3 text-base font-bold bg-white border-2 border-[#211F1B] rounded-xl outline-none focus:border-[#F15A24]"
                autoFocus
              />
              {error && <p className="text-xs font-bold text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-[#F15A24] text-white font-extrabold border-2 border-[#211F1B] shadow-[3px_3px_0px_#211F1B] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save & Continue'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
