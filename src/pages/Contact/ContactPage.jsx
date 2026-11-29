/* ============================================
   ContactPage — `/contact`
   --------------------------------------------
   One job: turning a visitor into an enquiry the studio receives. The full
   lead form is the centre of the page; calling and WhatsApp are one tap
   away for people who would rather talk; the studio's details are
   complete and truthful; "what happens next" removes the last hesitation;
   and the map costs nothing until the visitor asks for it.

     light  ContactHeader   "Let's create something meaningful." + the lede
     light  EnquirySection  #enquiry — quick contact, the form on paper,
                            the studio's details, one small photograph
     sand   NextSteps       "What happens next." — three steps
     dark   FindUs          #find-us — the address, directions, the map
                            facade — how Contact ends

   On a phone the first screen already offers a way to act (the quick-
   contact row under the header); no photograph competes with the form.
   The form's "Send enquiry" is the page's primary action
   (data-primary-cta); the dock reads "Write to us" here and scrolls to
   #enquiry instead of opening a second copy of the form.

   The page is ready for the transition as soon as it has mounted: its
   first screen is type and controls.
   ============================================ */

import React from 'react';
import usePageReady from '../../components/shell/transition/usePageReady';
import ContactHeader from './sections/ContactHeader';
import EnquirySection from './sections/EnquirySection';
import NextSteps from './sections/NextSteps';
import FindUs from './sections/FindUs';
import styles from './ContactPage.module.css';

const ContactPage = () => {
  usePageReady();

  return (
    <div className={`ia ${styles.page}`}>
      <ContactHeader />
      <EnquirySection />
      <NextSteps />
      <FindUs />
    </div>
  );
};

export default ContactPage;
