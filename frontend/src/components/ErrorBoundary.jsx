import { Component } from 'react';
import { Link } from 'react-router-dom';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="container">
          <div className="error-box" role="alert">
            <h1>Something went wrong rendering this view</h1>
            <p>{this.state.error.message}</p>
            <Link className="btn btn-secondary" to="/docs">
              Go to API Docs
            </Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
