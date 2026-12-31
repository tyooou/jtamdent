"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CONTACT_LOCATIONS } from "@/lib/contact";
import Select from "./Select";

export default function ContactForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    message: "",
    location: "",
  });
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (res.ok) {
        setSent(true);
        setFormData({ name: "", email: "", message: "", location: "" });
        setTimeout(() => setSent(false), 5000);
      } else {
        alert("Failed to send message. Please try again later.");
      }
    } catch (err) {
      alert(`Failed to send message. Please try again later. ${err}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <AnimatePresence>
        {isSubmitting && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="w-full text-center py-2 px-4 rounded-md bg-blue-100 text-blue-800 font-medium border border-blue-300 mb-2"
          >
            Sending your message...
          </motion.div>
        )}
        {sent && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.3 }}
            className="w-full text-center py-2 px-4 rounded-md bg-green-100 text-green-800 font-medium border border-green-300 mb-2"
          >
            Thank you! Your message has been sent.
          </motion.div>
        )}
      </AnimatePresence>

      <div>
        <label
          htmlFor="name"
          className="block text-base md:text-lg font-medium text-gray-700 mb-1.5"
        >
          Name
        </label>
        <input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          required
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
          placeholder="Your name"
        />
      </div>

      <div>
        <label
          htmlFor="email"
          className="block text-base md:text-lg font-medium text-gray-700 mb-1.5"
        >
          Email
        </label>
        <input
          type="email"
          id="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          required
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
          placeholder="your.email@example.com"
        />
      </div>

      <div>
        <label
          htmlFor="message"
          className="block text-base md:text-lg font-medium text-gray-700 mb-1.5"
        >
          Message
        </label>
        <textarea
          id="message"
          name="message"
          value={formData.message}
          onChange={handleChange}
          required
          rows={4}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-lg"
          placeholder="Tell us about your project..."
        />
      </div>

      {/* Which area the enquiry comes from; it goes in the email's subject line. */}
      <div>
        <label
          htmlFor="location"
          className="block text-base md:text-lg font-medium text-gray-700 mb-1.5"
        >
          Location
        </label>
        <Select
          id="location"
          name="location"
          value={formData.location}
          options={CONTACT_LOCATIONS}
          onChange={(location) => setFormData((prev) => ({ ...prev, location }))}
          placeholder="Select your location"
          required
        />
      </div>

      {/* Right-aligned with the message box above it. */}
      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="bg-black text-white py-2 px-6 rounded-2xl hover:bg-gray-800 transition-colors font-medium text-base cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Sending..." : "Send"}
        </button>
      </div>
    </form>
  );
}
