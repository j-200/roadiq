import { useState, useEffect } from "react";

function StatsCard({ title, value, icon, color = "blue" }) {
  const [animatedValue, setAnimatedValue] = useState(0);
  
  const colorClasses = {
    blue: "from-blue-500 to-blue-600",
    green: "from-green-500 to-green-600",
    red: "from-red-500 to-red-600",
    yellow: "from-yellow-500 to-yellow-600",
    purple: "from-purple-500 to-purple-600"
  };
  
  useEffect(() => {
    let start = 0;
    const duration = 1000;
    const increment = value / (duration / 16);
    
    const timer = setInterval(() => {
      start += increment;
      if (start >= value) {
        setAnimatedValue(value);
        clearInterval(timer);
      } else {
        setAnimatedValue(Math.floor(start));
      }
    }, 16);
    
    return () => clearInterval(timer);
  }, [value]);
  
  return (
    <div className="bg-linear-to-br from-slate-800 to-slate-900 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:scale-105">
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 bg-linear-to-r ${colorClasses[color]} rounded-xl flex items-center justify-center text-2xl`}>
          {icon || "📊"}
        </div>
      </div>
      
      <h3 className="text-gray-400 text-sm font-medium mb-2">
        {title}
      </h3>
      
      <p className="text-4xl font-bold text-white">
        {animatedValue.toLocaleString()}
      </p>
    </div>
  );
}

export default StatsCard;