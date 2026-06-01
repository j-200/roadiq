function Loader({ message = "Processing..." }) {
  return (
    <div className="flex flex-col justify-center items-center mt-10">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-blue-200 rounded-full"></div>
        <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin absolute top-0 left-0"></div>
      </div>
      <p className="mt-4 text-gray-400 font-medium animate-pulse">
        {message}
      </p>
    </div>
  );
}

export default Loader;