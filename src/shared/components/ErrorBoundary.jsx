import React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

// Error Boundary yalnız CLASS komponent kimi yazıla bilər — React hələ
// funksional komponentlər üçün bu API-ni təqdim etmir.
// getDerivedStateFromError və componentDidCatch render zamanı (aşağıda
// olan) xəta baş verərsə işə düşür, amma event handler-lərdəki (onClick və s.)
// xətaları TUTMUR — onlar öz try/catch-i ilə idarə olunmalıdır.
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // Real layihədə bura Sentry/log servisinə göndərmə əlavə olunardı.
    console.error("ErrorBoundary tutdu:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <AlertTriangle size={20} />
          <div className="error-boundary-text">
            <strong>{this.props.title || "Nəsə səhv getdi"}</strong>
            <span>
              {this.props.message ||
                "Bu hissədə gözlənilməz xəta baş verdi, amma tətbiqin qalanı işləməyə davam edir."}
            </span>
          </div>
          <button className="btn-ghost" onClick={this.handleReset}>
            <RotateCcw size={14} /> Yenidən cəhd et
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
