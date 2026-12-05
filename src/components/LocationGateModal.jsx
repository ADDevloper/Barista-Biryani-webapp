import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Navigation, Search, X, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { checkServiceability } from '../api/client';
import { loadGoogleMaps } from '../utils/loadGoogleMaps';

export function LocationGateModal({ isOpen, onClose, selectedLocation, onSelectLocation }) {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [mapsReady, setMapsReady] = useState(false);

  const [previewLocation, setPreviewLocation] = useState(selectedLocation || null);
  const [resolvingPin, setResolvingPin] = useState(false);

  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const geocoderRef = useRef(null);
  const autocompleteRef = useRef(null);
  const placesServiceRef = useRef(null);
  const sessionTokenRef = useRef(null);

  // Reverse geocode (lat, lng) with Google Geocoder + check backend serviceability
  const resolveCoordinates = async (lat, lng, customLabel = null) => {
    setResolvingPin(true);
    setGpsError('');
    try {
      let readableName = customLabel;
      let city = 'Selected Area';

      if (!readableName && geocoderRef.current) {
        const geoRes = await new Promise((resolve) => {
          geocoderRef.current.geocode({ location: { lat, lng } }, (results, status) => {
            if (status === 'OK' && results?.[0]) {
              resolve(results[0]);
            } else {
              resolve(null);
            }
          });
        });

        if (geoRes) {
          const parts = geoRes.formatted_address.split(',');
          readableName = parts.slice(0, 3).join(',').trim();
          const cityComp = geoRes.address_components?.find((c) =>
            c.types.includes('locality')
          );
          if (cityComp) city = cityComp.long_name;
        }
      }

      let service = { serviceable: true, fee: 35, eta: '25 mins', distanceKm: null };
      try {
        service = await checkServiceability(lat, lng, readableName);
      } catch {
        // Fallback if local backend isn't running yet
      }
      setPreviewLocation({
        id: 'google-pinned',
        lat,
        lng,
        ...service,
        name: readableName || service.name || `Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        city,
      });
    } catch (err) {
      setGpsError(err.message || 'Could not resolve location.');
    } finally {
      setResolvingPin(false);
    }
  };

  // Load Google Maps & initialize map when modal opens
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;

    loadGoogleMaps()
      .then((gmaps) => {
        if (cancelled || !mapContainerRef.current) return;

        const initialLat = selectedLocation?.lat || 21.22565536329738;
        const initialLng = selectedLocation?.lng || 81.63527168808127;

        const map = new gmaps.Map(mapContainerRef.current, {
          center: { lat: initialLat, lng: initialLng },
          zoom: 16,
          disableDefaultUI: true,
          zoomControl: true,
        });

        const marker = new gmaps.Marker({
          position: { lat: initialLat, lng: initialLng },
          map,
          draggable: true,
          animation: gmaps.Animation.DROP,
        });

        geocoderRef.current = new gmaps.Geocoder();
        sessionTokenRef.current = new gmaps.places.AutocompleteSessionToken();

        marker.addListener('dragend', () => {
          const pos = marker.getPosition();
          resolveCoordinates(pos.lat(), pos.lng());
        });

        map.addListener('click', (e) => {
          const lat = e.latLng.lat();
          const lng = e.latLng.lng();
          marker.setPosition({ lat, lng });
          resolveCoordinates(lat, lng);
        });

        mapRef.current = map;
        markerRef.current = marker;
        setMapsReady(true);
      })
      .catch((err) => {
        if (!cancelled) setGpsError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  // Debounced Google Places (New) AutocompleteSuggestion
  useEffect(() => {
    if (!mapsReady || !window.google?.maps?.places?.AutocompleteSuggestion || query.trim().length < 3) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const { suggestions: results } =
          await window.google.maps.places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
            input: query.trim(),
            includedRegionCodes: ['in'],
            sessionToken: sessionTokenRef.current,
          });
        setSuggestions(results || []);
      } catch {
        setSuggestions([]);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, mapsReady]);

  if (!isOpen) return null;

  const moveMapTo = (lat, lng, label = null) => {
    mapRef.current?.panTo({ lat, lng });
    mapRef.current?.setZoom(16);
    markerRef.current?.setPosition({ lat, lng });
    resolveCoordinates(lat, lng, label);
  };

  const handleSelectPrediction = async (suggestion) => {
    try {
      const place = suggestion.placePrediction.toPlace();
      await place.fetchFields({ fields: ['location', 'formattedAddress', 'displayName'] });
      if (place.location) {
        const lat = place.location.lat();
        const lng = place.location.lng();
        const text = suggestion.placePrediction.text?.text || place.formattedAddress || place.displayName;
        const shortLabel = text.split(',').slice(0, 3).join(',').trim();
        setQuery('');
        setSuggestions([]);
        sessionTokenRef.current = new window.google.maps.places.AutocompleteSessionToken();
        moveMapTo(lat, lng, shortLabel);
      }
    } catch (err) {
      setGpsError(err.message || 'Could not fetch place details.');
    }
  };

  const handleDetectGPS = () => {
    setGpsError('');
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setDetecting(false);
        moveMapTo(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        setDetecting(false);
        setGpsError(
          err.code === 1
            ? 'Location permission denied. Please allow GPS access or search your address below.'
            : 'Unable to fetch GPS signal. Please try again.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleConfirm = () => {
    if (!previewLocation) return;
    onSelectLocation(previewLocation);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#211F1B]/70 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-md bg-[#FFF4DE] border-2 border-[#211F1B] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
        <div className="bg-[#211F1B] text-[#FFF4DE] px-5 py-4 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-[#F15A24]" />
            <h2 className="font-display font-bold text-lg">Select Delivery Location</h2>
          </div>
          {selectedLocation && (
            <button onClick={onClose} className="p-1 rounded-full hover:bg-white/10 transition cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-4 space-y-3 overflow-y-auto">
          {/* 1. Google Places Autocomplete */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#8D351F] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search area, street (e.g. Tikrapara, Raipur)..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-white border-2 border-[#211F1B]/20 focus:border-[#F15A24] outline-none text-sm font-medium"
            />
            {searching && (
              <Loader2 className="w-4 h-4 animate-spin text-[#F15A24] absolute right-3 top-1/2 -translate-y-1/2" />
            )}

            {suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border-2 border-[#211F1B] rounded-xl shadow-xl z-[1000] max-h-48 overflow-y-auto divide-y divide-[#211F1B]/10">
                {suggestions.map((item, idx) => (
                  <button
                    key={item.placePrediction?.placeId || idx}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectPrediction(item);
                    }}
                    className="w-full text-left px-3.5 py-2.5 text-xs font-semibold text-[#211F1B] hover:bg-[#FFF4DE] transition cursor-pointer"
                  >
                    {item.placePrediction?.text?.text}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 2. Live GPS Button */}
          <button
            onClick={handleDetectGPS}
            disabled={detecting}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-white border-2 border-[#211F1B] text-[#F15A24] font-extrabold text-xs sm:text-sm hover:bg-[#FFF4DE] transition cursor-pointer disabled:opacity-70"
          >
            <Navigation className={`w-4 h-4 ${detecting ? 'animate-spin' : ''}`} />
            {detecting ? 'Fetching real GPS...' : 'Use Current Location (Live GPS)'}
          </button>

          {gpsError && (
            <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {gpsError}
            </div>
          )}

          {/* 3. Google Map Pin Drop */}
          <div className="relative rounded-2xl overflow-hidden border-2 border-[#211F1B] h-52 bg-[#e5e0d8]">
            <div ref={mapContainerRef} className="w-full h-full" />
            <div className="absolute bottom-2 left-2 right-2 pointer-events-none flex justify-center">
              <span className="px-2.5 py-1 rounded-full bg-[#211F1B]/85 text-[#FFF4DE] text-[10px] font-bold">
                Drag pin or tap map to adjust exact spot
              </span>
            </div>
          </div>

          {/* Resolved Address & Serviceability Preview */}
          {previewLocation && (
            <div
              className={`p-3.5 rounded-2xl border-2 flex items-start justify-between gap-3 ${
                previewLocation.serviceable
                  ? 'bg-white border-[#211F1B]'
                  : 'bg-red-50 border-red-400'
              }`}
            >
              <div className="min-w-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8D351F]">
                  {resolvingPin ? 'Resolving address...' : 'Pinned Address'}
                </div>
                <div className="font-bold text-sm text-[#211F1B] truncate mt-0.5">
                  {previewLocation.name}
                </div>
                <div className="text-xs text-[#211F1B]/65 mt-0.5">
                  {previewLocation.serviceable
                    ? `${previewLocation.distanceKm ?? ''} km away • Est. ${previewLocation.eta} • ₹${previewLocation.fee} delivery`
                    : `Outside ${previewLocation.maxRadiusKm || 6}km delivery zone (${previewLocation.distanceKm ?? ''} km away)`}
                </div>
              </div>
              {previewLocation.serviceable ? (
                <CheckCircle2 className="w-5 h-5 text-[#F15A24] shrink-0 mt-1" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 mt-1" />
              )}
            </div>
          )}
        </div>

        <div className="p-4 bg-white border-t-2 border-[#211F1B] shrink-0">
          <button
            onClick={handleConfirm}
            disabled={!previewLocation || resolvingPin}
            className="w-full py-3.5 px-5 rounded-xl bg-[#F15A24] text-white font-extrabold text-sm border-2 border-[#211F1B] shadow-[3px_3px_0px_#211F1B] cursor-pointer disabled:opacity-60"
          >
            Confirm Location
          </button>
        </div>
      </div>
    </div>
  );
}
