A portfolio website for [Jaidyn Tam](https://www.linkedin.com/in/jaidyntam/).

www.jtamdent.com.au

# Managing your website content

The website's photos, videos and text are managed in **Sanity**, an online content editor. It replaces the old admin page at `jtamdent.com.au/admin`, which no longer works.

Your new editor is at **[www.jtamdent.com.au/studio](https://www.jtamdent.com.au/studio)**.

## One-time setup

Your developer handles the technical side. You only need to do the steps below, which take about 10 minutes.

### 1. Create a Sanity account

1. Go to [sanity.io](https://www.sanity.io) and click **Get started** (or **Sign up**).
2. Sign up with Google, GitHub, or your email address. Use an address you'll keep long term (for example `info@jtamdent.com.au`), because whoever owns this account owns the website's content.

### 2. Create the project

1. Go to [sanity.io/manage](https://www.sanity.io/manage).
2. Click **Create new project** and name it `jtamdent`.
3. When asked about a plan, choose the **Free** plan. It should be enough for this website. You can check how much you're using at any time on the project's **Usage** page in [sanity.io/manage](https://www.sanity.io/manage).
4. If you are asked about a dataset, keep the default name, `production`.

### 3. Invite your developer

1. In [sanity.io/manage](https://www.sanity.io/manage), open the `jtamdent` project.
2. Go to the **Members** tab and click **Invite members**.
3. Enter your developer's email address and choose the **Administrator** role.

### 4. Send your developer the Project ID

The **Project ID** is a short code of letters and numbers shown at the top of the project page in [sanity.io/manage](https://www.sanity.io/manage). Send it to your developer.

The Project ID is not a password, so it's fine to email it. Don't send your Sanity password to anyone.

### 5. Wait for your developer to move your content

Your developer will copy everything from the old system: photos, videos, recent works, landing videos, metrics, the About text, your profile photo, and the email sign-up and unsubscribe lists. They'll let you know when it's done.

### 6. Check your content

1. Go to [www.jtamdent.com.au/studio](https://www.jtamdent.com.au/studio) and log in with the same Sanity account.
2. Look through each section on the left and check that everything is there.
3. Tell your developer if anything is missing or looks wrong.

### 7. Keep the old system until your developer says otherwise

The old content was stored with a service called **Supabase**. Don't cancel or delete it until your developer confirms the new system is working. After that, if you pay for Supabase, you can cancel it.

## Editing your website

Log in at **[www.jtamdent.com.au/studio](https://www.jtamdent.com.au/studio)**. Each item in the left-hand menu controls one part of the website:

| Section | What it controls |
| --- | --- |
| **Team** | The white cards near the bottom of the home page, above the contact form, one per person (the navigation bar's **About** button scrolls to them). Fill in their **Name**, **Role** (optional), a **Profile photo** (set the hotspot on their face), **About them** (a short introduction) and **LinkedIn** (optional: their name becomes a link to it). **Display order** sets the sequence: 0 is first. A person shows once they have a photo. |
| **About** | Only shown while there's no one in **Team** yet: the older "Hey, I'm Jaidyn." heading and introduction text. |
| **FAQs** | The "Frequently asked questions" list below the contact form on the home page. Each has a **Question** and its **Answer** (shown when the question is opened). **Display order** sets the sequence: 0 is first. The section stays hidden until there is at least one FAQ. |
| **Contact** | The photo beside the contact form on the home page (on larger screens). Set its hotspot so the subject stays in view. Leave it empty to use the newest photo from **Photos**. Messages sent through the form (name, email, message and location) arrive at info@jtamdent.com.au. Visitors pick their location from Sydney, Melbourne, Gold Coast or Other, and it appears in the subject line so you can tell which area a lead is from. |
| **Profile** | Your photo next to the About text (also only shown while **Team** is empty). Fill in the **Alt text** field with a short description of the photo, for screen readers. |
| **Photos** | The Photography page. Pick **Commercial** or **Product** so the filters on that page work. The newest photos appear first. |
| **Videos** | The Videography page. Upload the video to Vimeo first, then paste its Vimeo link here. Choose **16:9** for landscape or **9:16** for portrait. |
| **Recent Works** | The "Recent Work" carousel on the home page. Each item takes one image or video, a title and a short description. The cards start in a pile, spread out into a row as visitors scroll to them, then drift slowly sideways on a loop, pausing while someone points at them. Arrows and dots under the cards let visitors jump between works. Items are in order from newest to oldest. Every card is 16:9 (widescreen), so other shapes are cropped to fit: landscape images and videos work best. Videos play by themselves (muted, on repeat, with no controls); upload the video file itself, not a still from it. |
| **Landing Videos** | The full-screen video at the top of the home page. Keep exactly one **Desktop** video and one **Mobile** video. |
| **Companies** | The slowly scrolling strip of company logos on the home page, between Recent Work and Testimonials. Add the company's name and logo (an SVG, or a PNG with a transparent background, looks best). **Website** is optional: if you fill it in, clicking the logo opens that site. **Display order** sets the sequence: 0 is first. The strip stays hidden until there is at least one company. |
| **Testimonials** | The slowly moving carousel of testimonial photo cards on the home page, under Recent Work; the navigation bar's **Testimonials** button scrolls to it. Fill in the person's **Name**, their **Role** (optional, e.g. "Principal Dentist, Smile Co."), their **LinkedIn** profile link (optional: if you add one, clicking their name opens it), a **Profile picture** (optional: a square photo of their face works best, and without one their initials are shown), a **Background photo** (optional: it fills the card behind the quote; portrait photos fit best, and set the hotspot) and the **Testimonial** itself (two to four sentences fits a card best). **Display order** sets the sequence: 0 is first. The section stays hidden until there is at least one testimonial. |
| **Services** | The black "Services" block on the home page, under Testimonials; the navigation bar's **Services** button scrolls to it. Each service is a card on the left, with its photo on the right: pointing at a card (or tapping it on a phone) opens it to show its description and its photo. Fill in the **Title**, a short **Description** (two or three sentences) and a **Photo**. Photos are cropped to fit, so use the hotspot to keep the subject in view. The photo's optional **Caption** (open the photo to find it) appears on a small glass card over it. **Display order** sets the sequence: 0 is first. The block stays hidden until there is at least one service with a photo. |
| **Metrics** | The numbers stacked over the right of the landing video on larger screens (for example "300+ Hours of content"); the first three are shown. The **Description** isn't shown anywhere at the moment. **Display order** sets their position: 0 is first, then 1, then 2. |
| **Emails** | People who signed up for the pricing brochure. The sign-up box is no longer on the website, so no new entries are added; existing ones are kept. |
| **Unsubscribe** | People who unsubscribed, and their reason if they gave one. Entries are added automatically. |

### Making a change

1. Open a section and click an item to edit it, or click the **+** button (or **Create**) to add a new one.
2. Make your changes. Sanity saves a draft as you type, but **the website doesn't change until you click Publish** in the bottom-right corner.
3. After you publish, refresh the website. The change should appear within a minute.

To remove something from the website, open it, click the **⋯** menu next to Publish, and choose **Delete**. To hide it without deleting it, choose **Unpublish**.

### Tips

- **Images:** use JPG or PNG. Try to keep each file under about 5 MB, because very large photos make the Photography page slow to load.
- **Videos for Recent Works and Landing Videos:** MP4 works best. Keep landing videos short (under about 30 seconds) and compressed so the home page loads quickly.
- **Brochure and unsubscribe lists:** don't edit or delete entries. They are used to stop people from receiving emails after they unsubscribe.

## Giving someone else access

To let another person edit the website:

1. Go to [sanity.io/manage](https://www.sanity.io/manage) and open the `jtamdent` project.
2. Go to **Members** and click **Invite members**.
3. Choose the **Editor** role. Editors can change content but can't change project settings or remove people.

You can remove someone at any time from the same page.

## Need help?

Contact your developer for anything technical, such as the website not loading, the editor showing an error, or wanting a new section added.
