import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Phone, User, Loader2, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { sendPhoneOtp, verifyPhoneOtp, updateProfileName, user, profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [fullName, setFullName] = useState('');
  const [step, setStep] = useState('phone'); // 'phone' | 'otp' | 'name'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (user && profile?.full_name) {
    navigate(from, { replace: true });
    return null;
  }

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await sendPhoneOtp(phone);
      setStep('otp');
    } catch (err) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { profile: loaded } = await verifyPhoneOtp(phone, otp);
      if (!loaded?.full_name) {
        setStep('name');
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveName = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await updateProfileName(fullName);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to save name');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-[#FFF4DE] border-2 border-[#211F1B] rounded-3xl shadow-[6px_6px_0px_#211F1B] overflow-hidden">
        <div className="bg-[#211F1B] text-[#FFF4DE] px-6 py-4 flex items-center gap-2.5">
          {step === 'name' ? <User className="w-5 h-5 text-[#F15A24]" /> : <Phone className="w-5 h-5 text-[#F15A24]" />}
          <div>
            <h1 className="font-display font-bold text-xl">
              {step === 'phone' ? 'Sign In with Mobile' : step === 'otp' ? 'Verify OTP' : 'Your Name'}
            </h1>
            <p className="text-xs text-[#FFF4DE]/70 mt-0.5">
              One-time login for orders & live tracking
            </p>
          </div>
        </div>

        <div className="p-6">
          {step === 'phone' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div className="flex items-center bg-white border-2 border-[#211F1B] rounded-xl overflow-hidden focus-within:border-[#F15A24]">
                <span className="px-3.5 py-3 bg-[#FFF4DE] border-r border-[#211F1B]/15 font-bold text-sm">+91</span>
                <input
                  type="tel"
                  maxLength={10}
                  required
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
                className="w-full py-3 rounded-xl bg-[#F15A24] text-white font-extrabold border-2 border-[#211F1B] shadow-[3px_3px_0px_#211F1B] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Send OTP <ArrowRight className="w-4 h-4" /></>}
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <p className="text-xs text-[#211F1B]/75">
                Enter the 6-digit SMS code sent to <b>+91 {phone}</b>
              </p>
              <input
                type="text"
                maxLength={6}
                required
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
                className="w-full py-3 rounded-xl bg-[#211F1B] text-[#FFF4DE] font-extrabold border-2 border-[#211F1B] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify OTP'}
              </button>
            </form>
          )}

          {step === 'name' && (
            <form onSubmit={handleSaveName} className="space-y-4">
              <input
                type="text"
                required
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
                className="w-full py-3 rounded-xl bg-[#F15A24] text-white font-extrabold border-2 border-[#211F1B] shadow-[3px_3px_0px_#211F1B] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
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
