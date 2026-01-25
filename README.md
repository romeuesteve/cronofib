# CronoFIB

> *No deixis que per mala nota tinguis mal horari.*

A modern university schedule generator built with Astro and Tailwind CSS. Generates optimal class schedules from FIB (Facultat d'Informàtica de Barcelona) API data.

## Tech Stack

- **Framework**: Astro
- **Styling**: Tailwind CSS
- **API**: FIB (Facultat d'Informàtica de Barcelona)
- **Deployment**: Vercel

## Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

## Project Structure

```
src/
├── components/          # Astro components
│   ├── ui/            # Reusable UI components
│   ├── search/        # Subject search components
│   └── schedule/      # Schedule display components
├── lib/               # Utility functions and API clients
├── layouts/           # Page layouts
├── pages/             # Astro pages
└── styles/            # Global styles
```

## Deployment

This application generates static files that can be deployed to any static hosting platform:

- **Vercel**: `npm run build` and deploy the `dist/` folder
- **Netlify**: Build command `npm run build`, publish directory `dist

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

MIT License - feel free to use and modify for your own projects.

---

Built with ❤️ for FIB students
