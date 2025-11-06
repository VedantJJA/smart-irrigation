import React, { useState, useEffect } from 'react';
import { Droplets, Thermometer, Wind, Sun, Moon, Zap, AlertCircle, CheckCircle, Settings, Clock, Plus, ArrowLeft, Trash2, MapPin, Edit } from 'lucide-react';

const SoilTypes = {
  sandy: { fc: 12, pwp: 5, name: 'Sandy', color: 'bg-yellow-100' },
  loam: { fc: 30, pwp: 15, name: 'Loam', color: 'bg-amber-100' },
  clay: { fc: 40, pwp: 25, name: 'Clay', color: 'bg-orange-100' }
};

const Crops = {
  vegetables: { f: 0.3, rootDepth: 200, name: 'Vegetables', icon: '🥕' },
  cereals: { f: 0.4, rootDepth: 300, name: 'Cereals', icon: '🌾' },
  fruits: { f: 0.5, rootDepth: 400, name: 'Fruit Trees', icon: '🍎' }
};

export default function SmartIrrigation() {
  const [currentPage, setCurrentPage] = useState('fields');
  const [fields, setFields] = useState([
    { 
      id: 1, 
      name: 'North Field',
      location: 'Plot A-12',
      soilType: 'loam',
      crop: 'cereals',
      vwc: 22,
      lastIrrigation: null,
      logs: [],
      battery: 85
    }
  ]);
  const [selectedField, setSelectedField] = useState(null);
  const [showAddField, setShowAddField] = useState(false);
  const [newField, setNewField] = useState({
    name: '',
    location: '',
    soilType: 'loam',
    crop: 'cereals'
  });

  const [timeSpeed, setTimeSpeed] = useState(1);
  const [simulatedTime, setSimulatedTime] = useState(6 * 60);
  const [simulatedDay, setSimulatedDay] = useState(1);

  const [soilTemp, setSoilTemp] = useState(24);
  const [airTemp, setAirTemp] = useState(28);
  const [humidity, setHumidity] = useState(65);
  const [light, setLight] = useState(75);

  const [currentLight, setCurrentLight] = useState(75);
  const [currentAirTemp, setCurrentAirTemp] = useState(28);
  const [currentHumidity, setCurrentHumidity] = useState(65);

  const [isAutoMode, setIsAutoMode] = useState(false);

  const hours = Math.floor(simulatedTime / 60);
  const minutes = simulatedTime % 60;
  const isDaytime = hours >= 6 && hours < 18;
  const timeString = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

  const getBackgroundGradient = () => {
    if (hours >= 5 && hours < 7) return 'from-orange-200 via-pink-200 to-blue-200';
    if (hours >= 7 && hours < 17) return 'from-blue-100 via-cyan-50 to-green-50';
    if (hours >= 17 && hours < 19) return 'from-orange-300 via-purple-200 to-blue-300';
    return 'from-indigo-900 via-purple-900 to-blue-900';
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setSimulatedTime(prev => {
        const newTime = prev + (timeSpeed * 2);
        if (newTime >= 1440) {
          setSimulatedDay(d => d + 1);
          return newTime - 1440;
        }
        return newTime;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timeSpeed]);

  useEffect(() => {
    const interval = setInterval(() => {
      const hourFloat = simulatedTime / 60;
      
      let lightLevel = 0;
      if (isDaytime) {
        const hoursSinceSunrise = hourFloat - 6;
        lightLevel = Math.sin((hoursSinceSunrise / 12) * Math.PI) * 100;
      }
      const newLight = Math.max(0, Math.min(100, lightLevel + (Math.random() - 0.5) * 5));
      setLight(newLight);
      setCurrentLight(newLight);
      
      const tempCycle = Math.sin(((hourFloat - 6) / 24) * 2 * Math.PI);
      const baseAirTemp = 25 + tempCycle * 8;
      const newAirTemp = baseAirTemp + Math.random() * 2;
      setAirTemp(newAirTemp);
      setCurrentAirTemp(newAirTemp);
      
      const baseSoilTemp = 22 + tempCycle * 5;
      setSoilTemp(baseSoilTemp + Math.random());
      
      const baseHumidity = 70 - tempCycle * 25;
      const newHumidity = Math.max(40, Math.min(95, baseHumidity + (Math.random() - 0.5) * 5));
      setHumidity(newHumidity);
      setCurrentHumidity(newHumidity);
    }, 1000);
    return () => clearInterval(interval);
  }, [simulatedTime, isDaytime]);

  useEffect(() => {
    const interval = setInterval(() => {
      setFields(prevFields => prevFields.map(field => {
        const radiationFactor = Math.max(0.1, currentLight / 100);
        const tempFactor = Math.max(0.5, Math.pow(1.08, currentAirTemp - 20) / 4);
        const satVaporPressure = 0.6108 * Math.exp((17.27 * currentAirTemp) / (currentAirTemp + 237.3));
        const actualVaporPressure = (currentHumidity / 100) * satVaporPressure;
        const vpd = Math.max(0, satVaporPressure - actualVaporPressure);
        const vpdFactor = Math.max(0.2, vpd / 3);
        
        const soilDrainageFactor = {
          sandy: 1.4,
          loam: 1.0,
          clay: 0.7
        }[field.soilType];
        
        const baseEvapRate = 0.08;
        const dayNightMultiplier = isDaytime ? 1.0 : 0.15;
        
        const evapRate = baseEvapRate * radiationFactor * tempFactor * vpdFactor * soilDrainageFactor * dayNightMultiplier;
        const newVwc = Math.max(3, field.vwc - evapRate);

        let newBattery = field.battery;
        if (isDaytime && currentLight > 20) {
          newBattery = Math.min(100, field.battery + 0.12);
        } else {
          newBattery = Math.max(10, field.battery - 0.08);
        }

        return {
          ...field,
          vwc: parseFloat(newVwc.toFixed(1)),
          battery: parseFloat(newBattery.toFixed(1))
        };
      }));
    }, 1000);
    return () => clearInterval(interval);
  }, [currentLight, currentAirTemp, currentHumidity, isDaytime]);

  useEffect(() => {
    if (!isAutoMode) return;
    
    setFields(prevFields => prevFields.map(field => {
      const soil = SoilTypes[field.soilType];
      const cropData = Crops[field.crop];
      const aw = soil.fc - soil.pwp;
      const threshold = soil.pwp + cropData.f * aw;
      
      if (field.vwc <= threshold && !field.lastIrrigation) {
        const targetVwc = soil.pwp + 0.7 * aw;
        const deficit = Math.max(0, threshold - field.vwc);
        const waterLitersPerSqM = (deficit * cropData.rootDepth / 100);
        const irrigationMinutes = Math.ceil(waterLitersPerSqM * 0.8);
        
        const log = {
          time: timeString,
          day: simulatedDay,
          action: 'Auto Irrigation',
          volume: waterLitersPerSqM.toFixed(1) + ' L/m²',
          duration: irrigationMinutes + ' min',
          vwcBefore: field.vwc.toFixed(1),
          vwcAfter: targetVwc.toFixed(1)
        };
        
        setTimeout(() => {
          setFields(prev => prev.map(f => 
            f.id === field.id ? { ...f, lastIrrigation: null } : f
          ));
        }, 3000);

        return {
          ...field,
          vwc: targetVwc,
          lastIrrigation: true,
          logs: [log, ...field.logs.slice(0, 9)]
        };
      }
      return field;
    }));
  }, [fields, isAutoMode, timeString, simulatedDay]);

  const handleAddField = () => {
    if (!newField.name) return;
    
    const field = {
      id: Date.now(),
      name: newField.name,
      location: newField.location,
      soilType: newField.soilType,
      crop: newField.crop,
      vwc: 22,
      lastIrrigation: null,
      logs: [],
      battery: 85
    };
    
    setFields([...fields, field]);
    setNewField({ name: '', location: '', soilType: 'loam', crop: 'cereals' });
    setShowAddField(false);
  };

  const handleDeleteField = (id) => {
    setFields(fields.filter(f => f.id !== id));
  };

  const handleSelectField = (field) => {
    setSelectedField(field);
    setCurrentPage('monitor');
  };

  const handleIrrigate = (fieldId) => {
    setFields(prevFields => prevFields.map(field => {
      if (field.id !== fieldId) return field;
      
      const soil = SoilTypes[field.soilType];
      const cropData = Crops[field.crop];
      const aw = soil.fc - soil.pwp;
      const threshold = soil.pwp + cropData.f * aw;
      const targetVwc = soil.pwp + 0.7 * aw;
      const deficit = Math.max(0, threshold - field.vwc);
      const waterLitersPerSqM = (deficit * cropData.rootDepth / 100);
      const irrigationMinutes = Math.ceil(waterLitersPerSqM * 0.8);
      
      const log = {
        time: timeString,
        day: simulatedDay,
        action: 'Manual Irrigation',
        volume: waterLitersPerSqM.toFixed(1) + ' L/m²',
        duration: irrigationMinutes + ' min',
        vwcBefore: field.vwc.toFixed(1),
        vwcAfter: targetVwc.toFixed(1)
      };
      
      setTimeout(() => {
        setFields(prev => prev.map(f => 
          f.id === fieldId ? { ...f, lastIrrigation: null } : f
        ));
      }, 3000);

      return {
        ...field,
        vwc: targetVwc,
        lastIrrigation: true,
        logs: [log, ...field.logs.slice(0, 9)]
      };
    }));
  };

  const getFieldStatus = (field) => {
    const soil = SoilTypes[field.soilType];
    const cropData = Crops[field.crop];
    const aw = soil.fc - soil.pwp;
    const threshold = soil.pwp + cropData.f * aw;
    
    if (field.vwc <= soil.pwp) return { text: 'Critical', color: 'text-red-600', bg: 'bg-red-50' };
    if (field.vwc <= threshold) return { text: 'Needs Water', color: 'text-orange-600', bg: 'bg-orange-50' };
    if (field.vwc <= soil.fc) return { text: 'Optimal', color: 'text-green-600', bg: 'bg-green-50' };
    return { text: 'Saturated', color: 'text-blue-600', bg: 'bg-blue-50' };
  };

  if (currentPage === 'fields') {
    return (
      <div className={`min-h-screen bg-gradient-to-br ${getBackgroundGradient()} p-4 transition-colors duration-1000`}>
        <div className="max-w-6xl mx-auto">
          <div className="bg-white/95 backdrop-blur rounded-lg shadow-lg p-6 mb-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <h1 className="text-3xl font-bold text-green-800 mb-2">
                  🌱 My Fields
                </h1>
                <p className="text-gray-600">Manage your irrigation nodes</p>
              </div>
              <button
                onClick={() => setShowAddField(true)}
                className="flex items-center gap-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-semibold"
              >
                <Plus className="w-5 h-5" />
                Add Field
              </button>
            </div>
            
            <div className="flex items-center justify-between bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  {isDaytime ? <Sun className="w-8 h-8 text-yellow-500" /> : <Moon className="w-8 h-8 text-indigo-400" />}
                  <div>
                    <div className="text-3xl font-bold text-gray-800">{timeString}</div>
                    <div className="text-sm text-gray-600">Day {simulatedDay} - {isDaytime ? 'Daytime' : 'Nighttime'}</div>
                  </div>
                </div>
              </div>
              
              <div className="flex flex-col items-end gap-2">
                <div className="text-sm font-semibold text-gray-700">Speed</div>
                <div className="flex gap-2">
                  {[1, 5, 10, 30].map(speed => (
                    <button
                      key={speed}
                      onClick={() => setTimeSpeed(speed)}
                      className={`px-3 py-1 rounded text-sm font-semibold transition ${
                        timeSpeed === speed ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      }`}
                    >
                      {speed}x
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white/95 backdrop-blur rounded-lg shadow-lg p-4 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-gray-800">Automatic Irrigation Mode</h3>
                <p className="text-sm text-gray-600">All fields will irrigate automatically when needed</p>
              </div>
              <button
                onClick={() => setIsAutoMode(!isAutoMode)}
                className={`px-6 py-3 rounded-lg font-semibold transition ${
                  isAutoMode ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                }`}
              >
                {isAutoMode ? '✓ Auto ON' : 'Auto OFF'}
              </button>
            </div>
          </div>

          {showAddField && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-6">
                <h2 className="text-2xl font-bold text-gray-800 mb-4">Add New Field</h2>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Field Name *</label>
                    <input
                      type="text"
                      value={newField.name}
                      onChange={(e) => setNewField({...newField, name: e.target.value})}
                      placeholder="e.g., North Field"
                      className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Location</label>
                    <input
                      type="text"
                      value={newField.location}
                      onChange={(e) => setNewField({...newField, location: e.target.value})}
                      placeholder="e.g., Plot A-12"
                      className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Soil Type</label>
                    <select
                      value={newField.soilType}
                      onChange={(e) => setNewField({...newField, soilType: e.target.value})}
                      className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none"
                    >
                      {Object.entries(SoilTypes).map(([key, val]) => (
                        <option key={key} value={key}>{val.name}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Crop Type</label>
                    <select
                      value={newField.crop}
                      onChange={(e) => setNewField({...newField, crop: e.target.value})}
                      className="w-full p-3 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none"
                    >
                      {Object.entries(Crops).map(([key, val]) => (
                        <option key={key} value={key}>{val.icon} {val.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => setShowAddField(false)}
                    className="flex-1 px-4 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAddField}
                    disabled={!newField.name}
                    className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-semibold disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >
                    Add Field
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {fields.map(field => {
              const status = getFieldStatus(field);
              const soil = SoilTypes[field.soilType];
              const cropData = Crops[field.crop];
              
              return (
                <div key={field.id} className="bg-white/95 backdrop-blur rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition">
                  <div className={`p-4 ${status.bg} border-b-4 ${status.color.replace('text', 'border')}`}>
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="text-xl font-bold text-gray-800">{field.name}</h3>
                        {field.location && (
                          <p className="text-sm text-gray-600 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {field.location}
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => handleDeleteField(field.id)}
                        className="p-2 hover:bg-red-100 rounded transition"
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </button>
                    </div>
                    
                    <div className="flex items-center gap-2 text-sm">
                      <span className="px-2 py-1 bg-white rounded">{cropData.icon} {cropData.name}</span>
                      <span className="px-2 py-1 bg-white rounded">{soil.name} Soil</span>
                    </div>
                  </div>
                  
                  <div className="p-4">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-sm font-semibold text-gray-600">Soil Moisture</span>
                      <span className={`text-2xl font-bold ${status.color}`}>{field.vwc.toFixed(1)}%</span>
                    </div>
                    
                    <div className="w-full bg-gray-200 rounded-full h-3 mb-3">
                      <div
                        className="h-3 rounded-full transition-all bg-gradient-to-r from-red-400 via-yellow-400 via-green-400 to-blue-400"
                        style={{ width: `${Math.min(100, (field.vwc / soil.fc) * 100)}%` }}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between text-sm mb-4">
                      <span className={`font-semibold ${status.color}`}>{status.text}</span>
                      <span className="text-gray-600 flex items-center gap-1">
                        <Zap className={`w-4 h-4 ${field.battery > 50 ? 'text-green-500' : 'text-orange-500'}`} />
                        {field.battery.toFixed(0)}%
                      </span>
                    </div>
                    
                    <button
                      onClick={() => handleSelectField(field)}
                      className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-semibold"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {fields.length === 0 && (
            <div className="bg-white/95 backdrop-blur rounded-lg shadow-lg p-12 text-center">
              <p className="text-gray-500 text-lg mb-4">No fields added yet</p>
              <button
                onClick={() => setShowAddField(true)}
                className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition font-semibold"
              >
                <Plus className="w-5 h-5" />
                Add Your First Field
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  const field = fields.find(f => f.id === selectedField?.id);
  if (!field) return null;

  const soil = SoilTypes[field.soilType];
  const cropData = Crops[field.crop];
  const aw = soil.fc - soil.pwp;
  const threshold = soil.pwp + cropData.f * aw;
  const needsIrrigation = field.vwc <= threshold;
  const deficit = Math.max(0, threshold - field.vwc);
  const waterLitersPerSqM = deficit * cropData.rootDepth / 100;
  const irrigationMinutes = Math.ceil(waterLitersPerSqM * 0.8);

  const getStatusColor = () => {
    if (field.vwc <= soil.pwp) return 'text-red-600';
    if (field.vwc <= threshold) return 'text-orange-600';
    if (field.vwc <= soil.fc) return 'text-green-600';
    return 'text-blue-600';
  };

  const getStatusText = () => {
    if (field.vwc <= soil.pwp) return 'Critical - Water Stress';
    if (field.vwc <= threshold) return 'Irrigation Recommended';
    if (field.vwc <= soil.fc) return 'Optimal Moisture';
    return 'Saturated';
  };

  return (
    <div className={`min-h-screen bg-gradient-to-br ${getBackgroundGradient()} p-4 transition-colors duration-1000`}>
      <div className="max-w-6xl mx-auto">
        <div className="bg-white/95 backdrop-blur rounded-lg shadow-lg p-6 mb-6">
          <button
            onClick={() => setCurrentPage('fields')}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold mb-4"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Fields
          </button>
          
          <div className="flex justify-between items-start mb-4">
            <div>
              <h1 className="text-3xl font-bold text-green-800 mb-1">{field.name}</h1>
              <p className="text-gray-600 flex items-center gap-2">
                {field.location && <><MapPin className="w-4 h-4" />{field.location} • </>}
                {cropData.icon} {cropData.name} • {soil.name} Soil
              </p>
            </div>
          </div>
          
          <div className="flex items-center justify-between bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg p-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                {isDaytime ? <Sun className="w-8 h-8 text-yellow-500" /> : <Moon className="w-8 h-8 text-indigo-400" />}
                <div>
                  <div className="text-3xl font-bold text-gray-800">{timeString}</div>
                  <div className="text-sm text-gray-600">Day {simulatedDay}</div>
                </div>
              </div>
            </div>
            
            <div className="flex flex-col items-end gap-2">
              <div className="text-sm font-semibold text-gray-700">Speed</div>
              <div className="flex gap-2">
                {[1, 5, 10, 30].map(speed => (
                  <button
                    key={speed}
                    onClick={() => setTimeSpeed(speed)}
                    className={`px-3 py-1 rounded text-sm font-semibold transition ${
                      timeSpeed === speed ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-6">
          <div className="md:col-span-2 bg-white/95 backdrop-blur rounded-lg shadow-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-800">Soil Moisture Status</h2>
              <Droplets className={`w-8 h-8 ${getStatusColor()}`} />
            </div>
            
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-4xl font-bold text-gray-800">{field.vwc.toFixed(1)}%</span>
                <span className={`text-lg font-semibold ${getStatusColor()}`}>{getStatusText()}</span>
              </div>
              
              <div className="relative h-12 bg-gray-200 rounded-lg overflow-hidden">
                <div
                  className="absolute h-full bg-gradient-to-r from-red-400 via-yellow-400 via-green-400 to-blue-400 transition-all duration-1000"
                  style={{ width: `${Math.min(100, (field.vwc / soil.fc) * 100)}%` }}
                />
                <div className="absolute h-full w-1 bg-red-700" style={{ left: `${(soil.pwp / soil.fc) * 100}%` }} />
                <div className="absolute h-full w-1 bg-orange-600" style={{ left: `${(threshold / soil.fc) * 100}%` }} />
              </div>
              
              <div className="flex justify-between text-xs text-gray-600 mt-1">
                <span>PWP ({soil.pwp}%)</span>
                <span>Threshold ({threshold.toFixed(1)}%)</span>
                <span>FC ({soil.fc}%)</span>
              </div>
            </div>

            {needsIrrigation && (
              <div className="bg-orange-50 border-l-4 border-orange-500 p-4 mb-4">
                <div className="flex items-start">
                  <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5 mr-3" />
                  <div className="flex-1">
                    <h3 className="font-bold text-orange-800 mb-2">Irrigation Recommended</h3>
                    <p className="text-sm text-gray-700 mb-2">
                      Water deficit: {deficit.toFixed(1)}% VWC
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div className="bg-white p-2 rounded">
                        <strong>Water needed:</strong> {waterLitersPerSqM.toFixed(1)} L/m²
                      </div>
                      <div className="bg-white p-2 rounded">
                        <strong>Duration:</strong> {irrigationMinutes} minutes
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex gap-3">
              <button
                onClick={() => handleIrrigate(field.id)}
                disabled={!needsIrrigation || field.lastIrrigation}
                className={`flex-1 py-3 rounded-lg font-semibold transition ${
                  needsIrrigation && !field.lastIrrigation
                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                {field.lastIrrigation ? 'Irrigating...' : 'Start Irrigation'}
              </button>
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white/95 backdrop-blur rounded-lg shadow-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-gray-600">Soil Temp</span>
                <Thermometer className="w-5 h-5 text-orange-500" />
              </div>
              <p className="text-2xl font-bold text-gray-800">{soilTemp.toFixed(1)}°C</p>
            </div>

            <div className="bg-white/95 backdrop-blur rounded-lg shadow-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-gray-600">Air Temp</span>
                <Thermometer className="w-5 h-5 text-red-500" />
              </div>
              <p className="text-2xl font-bold text-gray-800">{airTemp.toFixed(1)}°C</p>
            </div>

            <div className="bg-white/95 backdrop-blur rounded-lg shadow-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-gray-600">Humidity</span>
                <Wind className="w-5 h-5 text-blue-500" />
              </div>
              <p className="text-2xl font-bold text-gray-800">{humidity.toFixed(0)}%</p>
            </div>

            <div className="bg-white/95 backdrop-blur rounded-lg shadow-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-gray-600">Light</span>
                {isDaytime ? <Sun className="w-5 h-5 text-yellow-500" /> : <Moon className="w-5 h-5 text-indigo-400" />}
              </div>
              <p className="text-2xl font-bold text-gray-800">{light.toFixed(0)}%</p>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                <div
                  className="h-2 rounded-full transition-all bg-gradient-to-r from-yellow-300 to-yellow-500"
                  style={{ width: `${light}%` }}
                />
              </div>
            </div>

            <div className="bg-white/95 backdrop-blur rounded-lg shadow-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-gray-600">Battery</span>
                <Zap className={`w-5 h-5 ${field.battery > 50 ? 'text-green-500' : 'text-orange-500'}`} />
              </div>
              <p className="text-2xl font-bold text-gray-800">{field.battery.toFixed(0)}%</p>
              <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                <div
                  className={`h-2 rounded-full transition-all ${
                    field.battery > 50 ? 'bg-green-500' : 'bg-orange-500'
                  }`}
                  style={{ width: `${field.battery}%` }}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {isDaytime && light > 20 ? '⚡ Charging' : '🔋 On Battery'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white/95 backdrop-blur rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Irrigation Log</h2>
          {field.logs.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No irrigation events yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">Day</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">Time</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">Action</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">Volume</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">Duration</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">VWC Before</th>
                    <th className="px-4 py-2 text-left font-semibold text-gray-700">VWC After</th>
                  </tr>
                </thead>
                <tbody>
                  {field.logs.map((log, idx) => (
                    <tr key={idx} className="border-t">
                      <td className="px-4 py-2 font-semibold">Day {log.day}</td>
                      <td className="px-4 py-2">{log.time}</td>
                      <td className="px-4 py-2">
                        <span className="inline-flex items-center text-green-700">
                          <CheckCircle className="w-4 h-4 mr-1" />
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-2 font-semibold">{log.volume}</td>
                      <td className="px-4 py-2">{log.duration}</td>
                      <td className="px-4 py-2 text-orange-600">{log.vwcBefore}%</td>
                      <td className="px-4 py-2 text-green-600">{log.vwcAfter}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-purple-50/90 backdrop-blur rounded-lg p-4 mb-6">
          <h3 className="font-semibold text-gray-800 mb-3">Current Evapotranspiration Factors</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div className="bg-white p-3 rounded">
              <div className="text-gray-600 mb-1">Radiation</div>
              <div className="font-bold text-yellow-600">{((currentLight / 100) * 100).toFixed(0)}%</div>
            </div>
            <div className="bg-white p-3 rounded">
              <div className="text-gray-600 mb-1">Temperature Effect</div>
              <div className="font-bold text-red-600">
                {(Math.pow(1.08, currentAirTemp - 20) / 4 * 100).toFixed(0)}%
              </div>
            </div>
            <div className="bg-white p-3 rounded">
              <div className="text-gray-600 mb-1">VPD (Drying Power)</div>
              <div className="font-bold text-orange-600">
                {(() => {
                  const sat = 0.6108 * Math.exp((17.27 * currentAirTemp) / (currentAirTemp + 237.3));
                  const actual = (currentHumidity / 100) * sat;
                  const vpd = Math.max(0, sat - actual);
                  return vpd.toFixed(2) + ' kPa';
                })()}
              </div>
            </div>
            <div className="bg-white p-3 rounded">
              <div className="text-gray-600 mb-1">Soil Drainage</div>
              <div className="font-bold text-amber-700">
                {field.soilType === 'sandy' ? 'Fast (1.4x)' : field.soilType === 'loam' ? 'Medium (1.0x)' : 'Slow (0.7x)'}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-blue-50/90 backdrop-blur rounded-lg p-4 text-sm text-gray-700">
          <p className="font-semibold mb-2">Advanced Simulation Model:</p>
          <ul className="space-y-1 ml-4">
            <li>• <strong>Radiation Factor:</strong> Solar intensity drives evapotranspiration (minimum 10% base rate)</li>
            <li>• <strong>Temperature Factor:</strong> Exponential relationship - evaporation increases with heat</li>
            <li>• <strong>VPD (Vapor Pressure Deficit):</strong> Combines temp & humidity - measures atmosphere's drying power</li>
            <li>• <strong>Soil Drainage:</strong> Sandy soil loses water 1.4× faster than loam, clay 0.7× slower</li>
            <li>• <strong>Night Rate:</strong> Evapotranspiration drops to 15% during nighttime (still active from soil evaporation)</li>
            <li>• <strong>Battery:</strong> Charges when light &gt; 20%, drains at 0.08%/sec at night (sensors + MCU power)</li>
          </ul>
        </div>
      </div>
    </div>
  );
}