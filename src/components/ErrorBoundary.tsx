import React, { Component, ErrorInfo, ReactNode } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface Props {
    children?: ReactNode;
}

interface State {
    hasError: boolean;
    error: string;
}

export default class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: '',
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error: error.message };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Uncaught error:', error, errorInfo);
    }

    private handleRetry = () => {
        this.setState({ hasError: false, error: '' });
    };

    public render() {
        if (this.state.hasError) {
            return (
                <View style={s.container}>
                    <View style={s.card}>
                        <Text style={s.title}>Something went wrong</Text>
                        <Text style={s.msg}>
                            {this.state.error || 'The app hit an unexpected error. Retry to continue.'}
                        </Text>
                        <TouchableOpacity style={s.btn} onPress={this.handleRetry}>
                            <Text style={s.btnTxt}>Try Again</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            );
        }

        return this.props.children;
    }
}

const s = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#0a0a0a',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    card: {
        backgroundColor: '#111',
        padding: 30,
        borderRadius: 20,
        alignItems: 'center',
        width: '100%',
        borderWidth: 1,
        borderColor: '#333',
    },
    title: {
        fontSize: 28,
        fontWeight: '900',
        color: '#EF4444',
        marginBottom: 15,
    },
    msg: {
        color: '#999',
        textAlign: 'center',
        marginBottom: 30,
        lineHeight: 22,
    },
    btn: {
        backgroundColor: '#1D4ED8',
        paddingHorizontal: 30,
        paddingVertical: 15,
        borderRadius: 10,
    },
    btnTxt: {
        color: '#fff',
        fontWeight: '900',
    },
});
