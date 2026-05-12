/**
 * SMS Utility
 * Currently logs to console. Replace with Twilio or any SMS provider.
 */
const sendSMS = async (phone, message) => {
  console.log(`📩 SMS to ${phone}: ${message}`);
  // To enable Twilio:
  // const client = require('twilio')(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);
  // await client.messages.create({ body: message, from: process.env.TWILIO_FROM, to: phone });
};

module.exports = sendSMS;
