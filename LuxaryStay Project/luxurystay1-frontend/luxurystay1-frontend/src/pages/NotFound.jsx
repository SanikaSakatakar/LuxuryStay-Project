import { Link } from "react-router-dom";
import { FaCompass } from "react-icons/fa";
import Layout from "../layouts/Layout";

export default function NotFound() {
  return (
    <Layout>
      <div className="max-w-xl mx-auto px-6 py-32 text-center">
        <FaCompass className="text-amber-400 text-6xl mx-auto mb-6" />
        <h1 className="text-6xl font-bold text-white">404</h1>
        <p className="text-gray-400 mt-3">Looks like this page checked out early.</p>
        <Link to="/" className="inline-block mt-8 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-black font-bold hover:scale-105 transition">
          Back to Home
        </Link>
      </div>
    </Layout>
  );
}
