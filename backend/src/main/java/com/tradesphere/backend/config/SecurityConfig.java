package com.tradesphere.backend.config;

import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.GeneralSecurityException;
import java.security.interfaces.RSAPublicKey;
import java.security.interfaces.RSAPrivateKey;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;

import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;

import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;

import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;

import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;

import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;

import org.springframework.security.web.SecurityFilterChain;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    // Secure password encoding
    @Bean
    public PasswordEncoder passwordEncoder() {

        return PasswordEncoderFactories
                .createDelegatingPasswordEncoder();
    }

    // Temporary demo users
    @Bean
    public UserDetailsService userDetailsService(
            PasswordEncoder encoder,
            @Value("${TRADESPHERE_TRADER_PASSWORD}") String traderPassword,
            @Value("${TRADESPHERE_OFFICER_PASSWORD}") String officerPassword
    ) {

        UserDetails trader = User.builder()
                .username("trader")
                .password(encoder.encode(traderPassword))
                .roles("TRADER")
                .build();

        UserDetails officer = User.builder()
                .username("officer")
                .password(encoder.encode(officerPassword))
                .roles("SETTLEMENT_OFFICER")
                .build();

        return new InMemoryUserDetailsManager(
                trader,
                officer
        );
    }

    // Authenticate username and password
    @Bean
    public AuthenticationManager authenticationManager(
            UserDetailsService users,
            PasswordEncoder encoder
    ) {

        DaoAuthenticationProvider provider
                = new DaoAuthenticationProvider(users);

        provider.setPasswordEncoder(encoder);

        return new ProviderManager(provider);
    }

    // Generate temporary RSA keys
    @Bean
    public KeyPair jwtKeyPair()
            throws GeneralSecurityException {

        KeyPairGenerator generator
                = KeyPairGenerator.getInstance("RSA");

        generator.initialize(2048);

        return generator.generateKeyPair();
    }

    // Sign JWT tokens
    @Bean
    public JwtEncoder jwtEncoder(KeyPair jwtKeyPair) {

        return NimbusJwtEncoder.withKeyPair(
                (RSAPublicKey) jwtKeyPair.getPublic(),
                (RSAPrivateKey) jwtKeyPair.getPrivate()
        ).build();
    }

    // Validate JWT tokens
    @Bean
    public JwtDecoder jwtDecoder(KeyPair jwtKeyPair) {

        NimbusJwtDecoder decoder
                = NimbusJwtDecoder.withPublicKey(
                        (RSAPublicKey) jwtKeyPair.getPublic()
                ).build();

        decoder.setJwtValidator(
                JwtValidators.createDefaultWithIssuer(
                        "tradesphere-local"
                )
        );

        return decoder;
    }

    // Convert JWT roles into Spring Security authorities
    @Bean
    public JwtAuthenticationConverter jwtAuthenticationConverter() {

        JwtGrantedAuthoritiesConverter authorities
                = new JwtGrantedAuthoritiesConverter();

        authorities.setAuthoritiesClaimName("roles");
        authorities.setAuthorityPrefix("");

        JwtAuthenticationConverter converter
                = new JwtAuthenticationConverter();

        converter.setJwtGrantedAuthoritiesConverter(
                authorities
        );

        return converter;
    }

    // Protect application endpoints
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationConverter converter
    ) throws Exception {

        http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(session
                        -> session.sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        )
                )
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/auth/login"
                        ).permitAll()
                        .requestMatchers(
                                HttpMethod.GET,
                                "/api/health"
                        ).permitAll()
                        .anyRequest().authenticated()
                )
                .oauth2ResourceServer(oauth2
                        -> oauth2.jwt(jwt
                                -> jwt.jwtAuthenticationConverter(
                                        converter
                                )
                        )
                );

        return http.build();
    }
}
